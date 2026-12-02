-- lovable-cron-fallback-reviewed: bounded outreach queue; job is armed by a trigger on enqueue and unschedules itself once no planned rows remain, 5-minute cadence is needed to spread sends evenly over 07-16 within the mail provider's rate limit
CREATE TABLE public.outreach_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL,
  lead_id text NOT NULL,
  lead_name text NOT NULL DEFAULT '',
  to_email text NOT NULL,
  send_date date NOT NULL,
  scheduled_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'planerad' CHECK (status IN ('planerad','skickar','skickad','misslyckad','avbruten','hoppad')),
  attempts integer NOT NULL DEFAULT 0,
  subject text,
  error text,
  claimed_at timestamptz,
  sent_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX outreach_queue_lead_active_uidx ON public.outreach_queue (source, lead_id) WHERE status IN ('planerad','skickar','skickad');
CREATE UNIQUE INDEX outreach_queue_email_pending_uidx ON public.outreach_queue (lower(to_email)) WHERE status IN ('planerad','skickar');
CREATE INDEX outreach_queue_due_idx ON public.outreach_queue (scheduled_at) WHERE status = 'planerad';
CREATE INDEX outreach_queue_date_idx ON public.outreach_queue (send_date DESC, scheduled_at);

GRANT SELECT, INSERT, UPDATE ON public.outreach_queue TO authenticated;
GRANT ALL ON public.outreach_queue TO service_role;
ALTER TABLE public.outreach_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read outreach queue" ON public.outreach_queue FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins plan outreach" ON public.outreach_queue FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update outreach queue" ON public.outreach_queue FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Planerar rader och hoppar tyst över leads eller adresser som redan ligger i kön. Körs som anroparen, så RLS gäller.
CREATE FUNCTION public.plan_outreach_rows(_rows jsonb) RETURNS integer
 LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE n integer;
BEGIN
  INSERT INTO public.outreach_queue (source, lead_id, lead_name, to_email, send_date, scheduled_at, created_by)
  SELECT r->>'source', r->>'lead_id', coalesce(r->>'lead_name',''), r->>'to_email', (r->>'send_date')::date, (r->>'scheduled_at')::timestamptz, auth.uid()
  FROM jsonb_array_elements(_rows) r
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END; $function$;
REVOKE ALL ON FUNCTION public.plan_outreach_rows(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.plan_outreach_rows(jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.dispatch_scheduled_hook(_path text)
 RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE t uuid; request_id bigint;
BEGIN
 IF _path NOT IN ('auto-blog','auto-checkout','expire-projects','indexnow','speed-check','send-activation-reminders','send-project-activation-reminders','send-renewal-reminders','bokio-quarter-reminder','scb-restaurants','tender-awards','outreach-send') THEN RAISE EXCEPTION 'Unknown scheduled hook'; END IF;
 INSERT INTO public.scheduled_hook_tickets(path) VALUES(_path) RETURNING ticket INTO t;
 SELECT net.http_post(url:='https://project--ca279a98-57d0-4a6f-8a70-6bae21c10c38.lovable.app/api/public/hooks/'||_path, headers:=jsonb_build_object('Content-Type','application/json','x-scheduler-ticket',t::text),body:='{}'::jsonb, timeout_milliseconds:=300000) INTO request_id;
 RETURN request_id;
END; $function$;

-- Körs av schemat: stänger av schemat när kön är tom, annars väcks appen bara när ett mejl är dags att gå (07-16 svensk tid).
CREATE FUNCTION public.outreach_tick() RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('outreach-cron'));
  IF NOT EXISTS (SELECT 1 FROM public.outreach_queue WHERE status = 'planerad') THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'outreach-send') THEN PERFORM cron.unschedule('outreach-send'); END IF;
    RETURN;
  END IF;
  IF extract(hour FROM now() AT TIME ZONE 'Europe/Stockholm') BETWEEN 7 AND 15
     AND EXISTS (SELECT 1 FROM public.outreach_queue WHERE status = 'planerad' AND scheduled_at <= now()) THEN
    PERFORM public.dispatch_scheduled_hook('outreach-send');
  END IF;
END; $function$;

-- Startar schemat när något planeras (även när en misslyckad rad läggs tillbaka i kön).
CREATE FUNCTION public.outreach_arm() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF EXISTS (SELECT 1 FROM public.outreach_queue WHERE status = 'planerad') THEN
    PERFORM pg_advisory_xact_lock(hashtext('outreach-cron'));
    IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'outreach-send') THEN
      PERFORM cron.schedule('outreach-send', '*/5 5-15 * * *', 'SELECT public.outreach_tick();');
    END IF;
  END IF;
  RETURN NULL;
END; $function$;
REVOKE ALL ON FUNCTION public.outreach_tick(), public.outreach_arm() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.outreach_tick() TO service_role;

CREATE TRIGGER outreach_queue_arm AFTER INSERT OR UPDATE OF status ON public.outreach_queue
  FOR EACH STATEMENT EXECUTE FUNCTION public.outreach_arm();