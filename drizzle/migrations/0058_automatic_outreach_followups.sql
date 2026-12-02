ALTER TABLE public.outreach_queue
  ADD COLUMN mail_type text NOT NULL DEFAULT 'forsta';

ALTER TABLE public.outreach_queue
  ADD CONSTRAINT outreach_queue_mail_type_check CHECK (mail_type IN ('forsta', 'uppfoljning'));

COMMENT ON COLUMN public.outreach_queue.mail_type IS 'forsta = första kontaktmejl; uppfoljning = automatisk uppföljning sju dagar efter kontakt';

DROP INDEX public.outreach_queue_lead_active_uidx;
CREATE UNIQUE INDEX outreach_queue_lead_active_uidx ON public.outreach_queue (source, lead_id, mail_type)
  WHERE status IN ('planerad','skickar','skickad');
CREATE INDEX outreach_queue_type_due_idx ON public.outreach_queue (mail_type, scheduled_at)
  WHERE status = 'planerad';
CREATE INDEX outreach_queue_type_sent_idx ON public.outreach_queue (mail_type, sent_at)
  WHERE status = 'skickad';

-- Lägger en uppföljning på första lediga vardag med plats inom den separata 150-kvoten.
-- Låset gör att samtidiga utskick inte kan planera in fler än kvoten på samma dag.
CREATE FUNCTION public.plan_outreach_followup(
  _source text,
  _lead_id text,
  _lead_name text,
  _to_email text,
  _eligible_at timestamptz,
  _created_by uuid DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _day date;
  _slot integer;
  _id uuid;
BEGIN
  IF _source NOT IN ('restaurang','restaurang_maps','verkstad','bygglov','konsult','redovisning','entreprenor','upphandling')
     OR _lead_id IS NULL OR _to_email IS NULL OR btrim(_to_email) = '' OR _eligible_at IS NULL THEN
    RETURN NULL;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('outreach-followup-plan'));
  _day := GREATEST((_eligible_at AT TIME ZONE 'Europe/Stockholm')::date, (now() AT TIME ZONE 'Europe/Stockholm')::date);
  -- Gamla uppföljningar som planeras efter dagens start går till nästa vardag, inte i en klump.
  IF _day = (now() AT TIME ZONE 'Europe/Stockholm')::date
     AND now() >= (((_day::timestamp + interval '7 hours') AT TIME ZONE 'Europe/Stockholm')) THEN
    _day := _day + 1;
  END IF;

  LOOP
    IF extract(isodow FROM _day) < 6 THEN
      SELECT count(*) INTO _slot
      FROM public.outreach_queue
      WHERE mail_type = 'uppfoljning' AND send_date = _day AND status IN ('planerad','skickar','skickad');
      EXIT WHEN _slot < 150;
    END IF;
    _day := _day + 1;
  END LOOP;

  INSERT INTO public.outreach_queue (
    source, lead_id, lead_name, to_email, send_date, scheduled_at, created_by, mail_type
  ) VALUES (
    _source,
    _lead_id,
    left(coalesce(_lead_name, ''), 200),
    lower(btrim(_to_email)),
    _day,
    ((_day::timestamp + interval '7 hours' + make_interval(secs => ((_slot + 0.5) * 216))) AT TIME ZONE 'Europe/Stockholm'),
    _created_by,
    'uppfoljning'
  )
  ON CONFLICT DO NOTHING
  RETURNING id INTO _id;
  RETURN _id;
END;
$function$;
REVOKE ALL ON FUNCTION public.plan_outreach_followup(text,text,text,text,timestamptz,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.plan_outreach_followup(text,text,text,text,timestamptz,uuid) TO service_role;

-- Samma regel oavsett om första mejlet skickades av kön eller för hand från en leadslista.
CREATE FUNCTION public.outreach_followup_after_contact() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _new jsonb := to_jsonb(NEW);
  _old jsonb := to_jsonb(OLD);
  _contacted text := TG_ARGV[2];
  _followup text := TG_ARGV[3];
  _email text := lower(btrim(coalesce(_new->>'email', '')));
  _name text := coalesce(_new->>'company_name', _new->>'name', _new->>'fastighet', '');
BEGIN
  IF _new->>'status' <> 'kontaktad'
     OR _new->>_contacted IS NULL
     OR _new->>_followup IS NOT NULL
     OR _old->>_contacted IS NOT NULL
     OR _email = ''
     OR coalesce(_new->>'dismissed_at', '') <> ''
     OR coalesce((_new->>'email_blocked')::boolean, false)
     OR coalesce((_new->>'ad_blocked')::boolean, false) THEN
    RETURN NULL;
  END IF;
  PERFORM public.plan_outreach_followup(
    TG_ARGV[0],
    _new->>TG_ARGV[1],
    _name,
    _email,
    (_new->>_contacted)::timestamptz + interval '7 days',
    auth.uid()
  );
  RETURN NULL;
END;
$function$;
REVOKE ALL ON FUNCTION public.outreach_followup_after_contact() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER outreach_followup_on_contact AFTER UPDATE OF contacted_at ON public.scb_establishments
  FOR EACH ROW EXECUTE FUNCTION public.outreach_followup_after_contact('restaurang','cfar_nr','contacted_at','followup_sent_at');
CREATE TRIGGER outreach_followup_on_contact AFTER UPDATE OF contacted_at ON public.restaurant_leads
  FOR EACH ROW EXECUTE FUNCTION public.outreach_followup_after_contact('restaurang_maps','id','contacted_at','followup_sent_at');
CREATE TRIGGER outreach_followup_on_contact AFTER UPDATE OF contacted_at ON public.scb_workshops
  FOR EACH ROW EXECUTE FUNCTION public.outreach_followup_after_contact('verkstad','cfar_nr','contacted_at','followup_sent_at');
CREATE TRIGGER outreach_followup_on_contact AFTER UPDATE OF contacted_at ON public.building_permits
  FOR EACH ROW EXECUTE FUNCTION public.outreach_followup_after_contact('bygglov','id','contacted_at','followed_up_at');
CREATE TRIGGER outreach_followup_on_contact AFTER UPDATE OF contacted_at ON public.pm_leads
  FOR EACH ROW EXECUTE FUNCTION public.outreach_followup_after_contact('konsult','id','contacted_at','followup_sent_at');
CREATE TRIGGER outreach_followup_on_contact AFTER UPDATE OF contacted_at ON public.accounting_leads
  FOR EACH ROW EXECUTE FUNCTION public.outreach_followup_after_contact('redovisning','id','contacted_at','followup_sent_at');
CREATE TRIGGER outreach_followup_on_contact AFTER UPDATE OF contacted_at ON public.trade_leads
  FOR EACH ROW EXECUTE FUNCTION public.outreach_followup_after_contact('entreprenor','id','contacted_at','followup_sent_at');
CREATE TRIGGER outreach_followup_on_contact AFTER UPDATE OF contacted_at ON public.tender_awards
  FOR EACH ROW EXECUTE FUNCTION public.outreach_followup_after_contact('upphandling','id','contacted_at','followup_sent_at');

-- Befintliga byggrelaterade kontakter får sin första automatiska uppföljning. Restauranglistorna väntar som beslutat.
SELECT public.plan_outreach_followup('verkstad', cfar_nr::text, coalesce(company_name,name,''), email, contacted_at + interval '7 days', NULL)
FROM public.scb_workshops
WHERE status='kontaktad' AND contacted_at IS NOT NULL AND followup_sent_at IS NULL AND dismissed_at IS NULL
  AND email IS NOT NULL AND btrim(email)<>'' AND NOT email_blocked AND NOT ad_blocked
  AND (pe_org_nr IS NULL OR public.public_org_nr(pe_org_nr) IS NOT NULL);
SELECT public.plan_outreach_followup('bygglov', id::text, coalesce(owner_name,fastighet,''), email, contacted_at + interval '7 days', NULL)
FROM public.building_permits
WHERE status='kontaktad' AND stage='klar' AND contacted_at IS NOT NULL AND followed_up_at IS NULL AND dismissed_at IS NULL
  AND email IS NOT NULL AND btrim(email)<>''
  AND (org_nr IS NULL OR public.public_org_nr(org_nr) IS NOT NULL);
SELECT public.plan_outreach_followup('konsult', id::text, coalesce(company_name,name,''), email, contacted_at + interval '7 days', NULL)
FROM public.pm_leads
WHERE status='kontaktad' AND contacted_at IS NOT NULL AND followup_sent_at IS NULL AND dismissed_at IS NULL
  AND email IS NOT NULL AND btrim(email)<>'' AND NOT email_blocked
  AND (org_nr IS NULL OR public.public_org_nr(org_nr) IS NOT NULL);
SELECT public.plan_outreach_followup('redovisning', id::text, coalesce(company_name,name,''), email, contacted_at + interval '7 days', NULL)
FROM public.accounting_leads
WHERE status='kontaktad' AND contacted_at IS NOT NULL AND followup_sent_at IS NULL AND dismissed_at IS NULL
  AND email IS NOT NULL AND btrim(email)<>'' AND NOT email_blocked
  AND (org_nr IS NULL OR public.public_org_nr(org_nr) IS NOT NULL);
SELECT public.plan_outreach_followup('entreprenor', id::text, coalesce(company_name,name,''), email, contacted_at + interval '7 days', NULL)
FROM public.trade_leads
WHERE status='kontaktad' AND contacted_at IS NOT NULL AND followup_sent_at IS NULL AND dismissed_at IS NULL
  AND email IS NOT NULL AND btrim(email)<>'' AND NOT email_blocked
  AND (org_nr IS NULL OR public.public_org_nr(org_nr) IS NOT NULL);
SELECT public.plan_outreach_followup('upphandling', id::text, coalesce(name,buyer,''), email, contacted_at + interval '7 days', NULL)
FROM public.tender_awards
WHERE status='kontaktad' AND contacted_at IS NOT NULL AND followup_sent_at IS NULL AND dismissed_at IS NULL
  AND email IS NOT NULL AND btrim(email)<>'' AND NOT email_blocked
  AND (org_nr IS NULL OR public.public_org_nr(org_nr) IS NOT NULL);
