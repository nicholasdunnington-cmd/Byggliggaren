CREATE TABLE IF NOT EXISTS public.scb_sync_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'running',
  trigger text NOT NULL DEFAULT 'manual',
  total_count integer,
  new_count integer,
  baseline boolean NOT NULL DEFAULT false,
  error text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
GRANT SELECT ON public.scb_sync_runs TO authenticated;
GRANT ALL ON public.scb_sync_runs TO service_role;
ALTER TABLE public.scb_sync_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read scb runs" ON public.scb_sync_runs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.scb_establishments (
  cfar_nr bigint PRIMARY KEY,
  pe_org_nr text,
  name text,
  company_name text,
  sni text,
  street text,
  post_nr text,
  city text,
  kommun text,
  lan text,
  employees_class text,
  ad_blocked boolean NOT NULL DEFAULT false,
  phone_blocked boolean NOT NULL DEFAULT false,
  email_blocked boolean NOT NULL DEFAULT false,
  phone text,
  email text,
  start_date date,
  enriched_at timestamptz,
  is_baseline boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'ny',
  first_run_id uuid REFERENCES public.scb_sync_runs(id) ON DELETE SET NULL,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS scb_establishments_new_idx ON public.scb_establishments (is_baseline, first_seen_at DESC);
GRANT SELECT, UPDATE ON public.scb_establishments TO authenticated;
GRANT ALL ON public.scb_establishments TO service_role;
ALTER TABLE public.scb_establishments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read scb establishments" ON public.scb_establishments FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update scb establishments" ON public.scb_establishments FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.dispatch_scheduled_hook(_path text)
 RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE t uuid; request_id bigint;
BEGIN
 IF _path NOT IN ('auto-blog','auto-checkout','expire-projects','indexnow','speed-check','send-activation-reminders','send-project-activation-reminders','send-renewal-reminders','bokio-quarter-reminder','scb-restaurants') THEN RAISE EXCEPTION 'Unknown scheduled hook'; END IF;
 INSERT INTO public.scheduled_hook_tickets(path) VALUES(_path) RETURNING ticket INTO t;
 SELECT net.http_post(url:='https://project--ca279a98-57d0-4a6f-8a70-6bae21c10c38.lovable.app/api/public/hooks/'||_path, headers:=jsonb_build_object('Content-Type','application/json','x-scheduler-ticket',t::text),body:='{}'::jsonb, timeout_milliseconds:=300000) INTO request_id;
 RETURN request_id;
END; $function$;

SELECT cron.schedule('scb-restaurants-weekly', '0 6 * * 1', $$SELECT public.dispatch_scheduled_hook('scb-restaurants');$$);
