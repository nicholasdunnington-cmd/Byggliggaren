CREATE TABLE public.craft_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cfar_nr bigint UNIQUE,
  name text NOT NULL,
  company_name text,
  org_nr text,
  email text,
  phone text,
  street text,
  post_nr text,
  city text,
  kommun text,
  lan text,
  sni text,
  employees_class integer,
  email_blocked boolean NOT NULL DEFAULT false,
  phone_blocked boolean NOT NULL DEFAULT false,
  enriched_at timestamptz,
  status text NOT NULL DEFAULT 'ny',
  notes text,
  contacted_at timestamptz,
  followup_sent_at timestamptz,
  dismissed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.craft_leads TO authenticated;
GRANT ALL ON public.craft_leads TO service_role;
ALTER TABLE public.craft_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage craft leads" ON public.craft_leads FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX craft_leads_pending_enrich_idx ON public.craft_leads (created_at) WHERE enriched_at IS NULL AND cfar_nr IS NOT NULL;
CREATE INDEX craft_leads_status_idx ON public.craft_leads (status);
CREATE INDEX craft_leads_lan_idx ON public.craft_leads (lan);
CREATE INDEX craft_leads_sni_idx ON public.craft_leads (sni);
CREATE INDEX craft_leads_email_idx ON public.craft_leads (lower(email)) WHERE email IS NOT NULL;

CREATE TRIGGER outreach_followup_on_contact AFTER UPDATE OF contacted_at ON public.craft_leads
  FOR EACH ROW EXECUTE FUNCTION public.outreach_followup_after_contact('hantverkare','id','contacted_at','followup_sent_at');

-- Hantverkarlistan (Entreprenadkoll) har egen avsändare och egen kvot på 100 per vardag; övriga listor räknas för sig.
CREATE OR REPLACE FUNCTION public.plan_outreach_followup(_source text, _lead_id text, _lead_name text, _to_email text, _eligible_at timestamp with time zone, _created_by uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _day date;
  _slot integer;
  _id uuid;
  _ek boolean := _source = 'hantverkare';
  _cap integer := CASE WHEN _source = 'hantverkare' THEN 100 ELSE 150 END;
BEGIN
  IF _source NOT IN ('restaurang','restaurang_befintlig','restaurang_maps','verkstad','bygglov','konsult','redovisning','entreprenor','upphandling','hantverkare')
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
    IF extract(isodow FROM _day) < 6 AND NOT public.swedish_red_day(_day) THEN
      SELECT count(*) INTO _slot
      FROM public.outreach_queue
      WHERE mail_type = 'uppfoljning' AND send_date = _day AND status IN ('planerad','skickar','skickad')
        AND (source = 'hantverkare') = _ek;
      EXIT WHEN _slot < _cap;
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
    ((_day::timestamp + interval '7 hours' + make_interval(secs => ((_slot + 0.5) * (32400.0 / _cap)))) AT TIME ZONE 'Europe/Stockholm'),
    _created_by,
    'uppfoljning'
  )
  ON CONFLICT DO NOTHING
  RETURNING id INTO _id;
  RETURN _id;
END;
$function$;

DROP FUNCTION public.claim_outreach_batch(text, timestamp with time zone, integer);
CREATE FUNCTION public.claim_outreach_batch(_mail_type text, _now timestamp with time zone, _limit integer, _group text DEFAULT 'ovriga')
 RETURNS SETOF outreach_queue
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _day date := (_now AT TIME ZONE 'Europe/Stockholm')::date;
  _day_start timestamptz := (_day::timestamp AT TIME ZONE 'Europe/Stockholm');
  _ek boolean := _group = 'entreprenadkoll';
  _sent integer;
  _room integer;
BEGIN
  IF _mail_type NOT IN ('forsta','uppfoljning') OR _group NOT IN ('ovriga','entreprenadkoll') OR _limit < 1 OR _limit > 25 THEN
    RAISE EXCEPTION 'Ogiltig utskicksgrupp eller batchstorlek';
  END IF;
  -- Röda dagar och stora aftnar går inga säljmejl; de väntar till nästa sänddag.
  IF public.swedish_red_day(_day) THEN
    RETURN;
  END IF;
  -- Uppföljningar och hela hantverkarlistan går bara på vardagar.
  IF (_mail_type = 'uppfoljning' OR _ek) AND extract(isodow FROM _day) >= 6 THEN
    RETURN;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('outreach-daily-quota'));
  SELECT count(*) INTO _sent
  FROM public.outreach_queue
  WHERE mail_type = _mail_type AND status = 'skickad' AND (source = 'hantverkare') = _ek
    AND sent_at >= _day_start AND sent_at < _day_start + interval '1 day';
  _room := GREATEST(0, CASE WHEN _ek THEN 100 WHEN _mail_type = 'uppfoljning' THEN 150 ELSE 400 END - _sent);
  IF _room = 0 THEN RETURN; END IF;

  -- Tillåter bara detta atomiska uttag att flytta en uppföljning till sändning.
  PERFORM set_config('app.outreach_batch_claim', '1', true);
  RETURN QUERY
  WITH candidates AS (
    SELECT q.id
    FROM public.outreach_queue q
    WHERE q.mail_type = _mail_type AND q.status = 'planerad' AND q.scheduled_at <= _now
      AND (q.source = 'hantverkare') = _ek
    ORDER BY q.scheduled_at, q.id
    LIMIT LEAST(_limit, _room)
    FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.outreach_queue q
    SET status = 'skickar', claimed_at = _now, attempts = q.attempts + 1
    FROM candidates c
    WHERE q.id = c.id
    RETURNING q.*
  )
  SELECT * FROM claimed;
END;
$function$;
REVOKE ALL ON FUNCTION public.claim_outreach_batch(text, timestamp with time zone, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_outreach_batch(text, timestamp with time zone, integer, text) TO service_role;