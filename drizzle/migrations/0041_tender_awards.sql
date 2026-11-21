CREATE TABLE public.tender_awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  award_key text NOT NULL UNIQUE,
  publication_number text NOT NULL,
  notice_url text,
  title text NOT NULL,
  buyer text,
  city text,
  value_sek numeric,
  published_on date,
  name text NOT NULL,
  org_nr text,
  email text,
  status text NOT NULL DEFAULT 'ny',
  contacted_at timestamptz,
  followup_sent_at timestamptz,
  email_blocked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tender_awards_published_idx ON public.tender_awards (published_on DESC);
GRANT SELECT, UPDATE ON public.tender_awards TO authenticated;
GRANT ALL ON public.tender_awards TO service_role;
ALTER TABLE public.tender_awards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read tender awards" ON public.tender_awards FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update tender awards" ON public.tender_awards FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.dispatch_scheduled_hook(_path text)
 RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE t uuid; request_id bigint;
BEGIN
 IF _path NOT IN ('auto-blog','auto-checkout','expire-projects','indexnow','speed-check','send-activation-reminders','send-project-activation-reminders','send-renewal-reminders','bokio-quarter-reminder','scb-restaurants','tender-awards') THEN RAISE EXCEPTION 'Unknown scheduled hook'; END IF;
 INSERT INTO public.scheduled_hook_tickets(path) VALUES(_path) RETURNING ticket INTO t;
 SELECT net.http_post(url:='https://project--ca279a98-57d0-4a6f-8a70-6bae21c10c38.lovable.app/api/public/hooks/'||_path, headers:=jsonb_build_object('Content-Type','application/json','x-scheduler-ticket',t::text),body:='{}'::jsonb, timeout_milliseconds:=300000) INTO request_id;
 RETURN request_id;
END; $function$;

SELECT cron.schedule('tender-awards-daily', '0 7 * * *', $$SELECT public.dispatch_scheduled_hook('tender-awards');$$);