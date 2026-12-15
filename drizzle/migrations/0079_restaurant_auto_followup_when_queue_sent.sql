CREATE OR REPLACE FUNCTION public.outreach_followup_after_contact()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _new jsonb := to_jsonb(NEW);
  _old jsonb := to_jsonb(OLD);
  _contacted text := TG_ARGV[2];
  _followup text := TG_ARGV[3];
  _email text := lower(btrim(coalesce(_new->>'email', '')));
  _name text := coalesce(_new->>'company_name', _new->>'name', _new->>'fastighet', '');
  -- Ställen ur SCB:s startlista hör till listan med befintliga restauranger och får dess uppföljning.
  _source text := CASE WHEN TG_ARGV[0] = 'restaurang' AND coalesce((_new->>'is_baseline')::boolean, false)
    THEN 'restaurang_befintlig' ELSE TG_ARGV[0] END;
BEGIN
  -- Restaurangmejl som skickats för hand från administratörens egen e-postapp följs upp för hand i listan.
  -- Bara de som gått ut via det automatiska utskicket får en automatisk uppföljning.
  IF TG_ARGV[0] IN ('restaurang', 'restaurang_maps') AND NOT EXISTS (
    SELECT 1 FROM public.outreach_queue q
    WHERE q.source = _source AND q.lead_id = _new->>TG_ARGV[1]
      AND q.mail_type = 'forsta' AND q.status IN ('skickar', 'skickad')
  ) THEN
    RETURN NULL;
  END IF;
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
    _source,
    _new->>TG_ARGV[1],
    _name,
    _email,
    (_new->>_contacted)::timestamptz + interval '7 days',
    auth.uid()
  );
  RETURN NULL;
END;
$function$;