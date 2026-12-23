CREATE FUNCTION public.add_swedish_workdays(_d date, _n integer) RETURNS date
LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE _left integer := GREATEST(_n, 0);
BEGIN
  WHILE _left > 0 LOOP
    _d := _d + 1;
    IF extract(isodow FROM _d) < 6 AND NOT public.swedish_red_day(_d) THEN _left := _left - 1; END IF;
  END LOOP;
  RETURN _d;
END; $function$;
REVOKE ALL ON FUNCTION public.add_swedish_workdays(date, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_swedish_workdays(date, integer) TO service_role;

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
  _at timestamptz;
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
  _at := (_new->>_contacted)::timestamptz;
  -- Hantverkarlistan följs upp sju vardagar efter första mejlet; övriga listor efter sju dagar.
  IF TG_ARGV[0] = 'hantverkare' THEN
    _at := (public.add_swedish_workdays((_at AT TIME ZONE 'Europe/Stockholm')::date, 7))::timestamp AT TIME ZONE 'Europe/Stockholm';
  ELSE
    _at := _at + interval '7 days';
  END IF;
  PERFORM public.plan_outreach_followup(_source, _new->>TG_ARGV[1], _name, _email, _at, auth.uid());
  RETURN NULL;
END;
$function$;
REVOKE ALL ON FUNCTION public.outreach_followup_after_contact() FROM PUBLIC, anon, authenticated;