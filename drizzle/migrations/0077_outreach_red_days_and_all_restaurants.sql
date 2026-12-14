-- lovable-cron-fallback-reviewed: bounded backlog of ~31k SCB rows at 5 calls/s; job is armed only by an admin action and unschedules itself when the backlog is drained
-- Svenska helgdagar samt midsommar-, jul- och nyårsafton: inga säljmejl de dagarna.
CREATE OR REPLACE FUNCTION public.swedish_red_day(_d date)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  y int := extract(year FROM _d)::int;
  a int := y % 19; b int := y / 100; c int := y % 100; d int := b / 4; e int := b % 4;
  f int := (b + 8) / 25; g int := (b - f + 1) / 3; h int := (19 * a + b - d - g + 15) % 30;
  i int := c / 4; k int := c % 4; l int := (32 + 2 * e + 2 * i - h - k) % 7; m int := (a + 11 * h + 22 * l) / 451;
  easter date := make_date(y, (h + l - 7 * m + 114) / 31, ((h + l - 7 * m + 114) % 31) + 1);
  june20 date := make_date(y, 6, 20);
  midsommardagen date := june20 + ((6 - extract(dow FROM june20)::int + 7) % 7);
  oct31 date := make_date(y, 10, 31);
  allahelgon date := oct31 + ((6 - extract(dow FROM oct31)::int + 7) % 7);
BEGIN
  RETURN _d IN (
    make_date(y, 1, 1), make_date(y, 1, 6), easter - 2, easter, easter + 1, make_date(y, 5, 1), easter + 39, easter + 49,
    make_date(y, 6, 6), midsommardagen - 1, midsommardagen, allahelgon,
    make_date(y, 12, 24), make_date(y, 12, 25), make_date(y, 12, 26), make_date(y, 12, 31)
  );
END; $function$;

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
BEGIN
  IF _source NOT IN ('restaurang','restaurang_befintlig','restaurang_maps','verkstad','bygglov','konsult','redovisning','entreprenor','upphandling')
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

CREATE OR REPLACE FUNCTION public.claim_outreach_batch(_mail_type text, _now timestamp with time zone, _limit integer)
 RETURNS SETOF outreach_queue
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _day date := (_now AT TIME ZONE 'Europe/Stockholm')::date;
  _day_start timestamptz := (_day::timestamp AT TIME ZONE 'Europe/Stockholm');
  _sent integer;
  _room integer;
BEGIN
  IF _mail_type NOT IN ('forsta','uppfoljning') OR _limit < 1 OR _limit > 25 THEN
    RAISE EXCEPTION 'Ogiltig utskicksgrupp eller batchstorlek';
  END IF;
  -- Röda dagar och stora aftnar går inga säljmejl; de väntar till nästa sänddag.
  IF public.swedish_red_day(_day) THEN
    RETURN;
  END IF;
  IF _mail_type = 'uppfoljning' AND extract(isodow FROM _day) >= 6 THEN
    RETURN;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('outreach-daily-quota'));
  SELECT count(*) INTO _sent
  FROM public.outreach_queue
  WHERE mail_type = _mail_type AND status = 'skickad'
    AND sent_at >= _day_start AND sent_at < _day_start + interval '1 day';
  _room := GREATEST(0, CASE WHEN _mail_type = 'uppfoljning' THEN 150 ELSE 400 END - _sent);
  IF _room = 0 THEN RETURN; END IF;

  -- Tillåter bara detta atomiska uttag att flytta en uppföljning till sändning.
  PERFORM set_config('app.outreach_batch_claim', '1', true);
  RETURN QUERY
  WITH candidates AS (
    SELECT q.id
    FROM public.outreach_queue q
    WHERE q.mail_type = _mail_type AND q.status = 'planerad' AND q.scheduled_at <= _now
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

CREATE OR REPLACE FUNCTION public.dispatch_scheduled_hook(_path text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE t uuid; request_id bigint;
BEGIN
 IF _path NOT IN ('auto-blog','auto-checkout','expire-projects','indexnow','speed-check','send-activation-reminders','send-project-activation-reminders','send-renewal-reminders','bokio-quarter-reminder','scb-restaurants','scb-restaurant-contacts','tender-awards','outreach-send') THEN RAISE EXCEPTION 'Unknown scheduled hook'; END IF;
 INSERT INTO public.scheduled_hook_tickets(path) VALUES(_path) RETURNING ticket INTO t;
 SELECT net.http_post(url:='https://project--ca279a98-57d0-4a6f-8a70-6bae21c10c38.lovable.app/api/public/hooks/'||_path, headers:=jsonb_build_object('Content-Type','application/json','x-scheduler-ticket',t::text),body:='{}'::jsonb, timeout_milliseconds:=300000) INTO request_id;
 RETURN request_id;
END; $function$;

-- Kontaktuppgifter för befintliga restauranger hämtas i små omgångar tills alla är klara.
CREATE INDEX IF NOT EXISTS scb_establishments_contacts_todo_idx ON public.scb_establishments (cfar_nr)
  WHERE is_baseline AND enriched_at IS NULL;

CREATE OR REPLACE FUNCTION public.scb_contacts_tick()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('scb-contacts-cron'));
  IF NOT EXISTS (
    SELECT 1 FROM public.scb_establishments
    WHERE is_baseline AND enriched_at IS NULL AND status = 'ny' AND dismissed_at IS NULL AND NOT ad_blocked AND NOT email_blocked
  ) THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'scb-restaurant-contacts') THEN PERFORM cron.unschedule('scb-restaurant-contacts'); END IF;
    RETURN;
  END IF;
  PERFORM public.dispatch_scheduled_hook('scb-restaurant-contacts');
END; $function$;

CREATE OR REPLACE FUNCTION public.scb_contacts_set(_on boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('scb-contacts-cron'));
  IF _on THEN
    IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'scb-restaurant-contacts') THEN
      PERFORM cron.schedule('scb-restaurant-contacts', '1-59/2 * * * *', 'SELECT public.scb_contacts_tick();');
    END IF;
  ELSIF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'scb-restaurant-contacts') THEN
    PERFORM cron.unschedule('scb-restaurant-contacts');
  END IF;
  RETURN _on;
END; $function$;

CREATE OR REPLACE FUNCTION public.scb_contacts_running()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  RETURN EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'scb-restaurant-contacts');
END; $function$;

REVOKE ALL ON FUNCTION public.scb_contacts_tick() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.scb_contacts_set(boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.scb_contacts_running() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.scb_contacts_set(boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.scb_contacts_running() TO authenticated;