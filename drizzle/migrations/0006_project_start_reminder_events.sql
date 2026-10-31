CREATE TABLE public.project_start_reminder_events (
 project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
 start_date date NOT NULL,
 ticket uuid NOT NULL DEFAULT gen_random_uuid(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '15 minutes',
 queued_at timestamptz,
 PRIMARY KEY(project_id,start_date), UNIQUE(ticket)
);
GRANT ALL ON public.project_start_reminder_events TO service_role;
ALTER TABLE public.project_start_reminder_events ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.project_start_reminder_ticket(p_ticket uuid)
RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT e.project_id FROM public.project_start_reminder_events e JOIN public.projects p ON p.id=e.project_id
 WHERE e.ticket=p_ticket AND e.expires_at>now() AND e.queued_at IS NULL AND p.active=false AND p.stripe_subscription_id IS NULL AND p.site_brand='byggliggaren'
 AND p.start_date=e.start_date AND p.start_date=(now() AT TIME ZONE 'Europe/Stockholm')::date+1 AND extract(hour FROM now() AT TIME ZONE 'Europe/Stockholm')=14;
$$;
REVOKE ALL ON FUNCTION public.project_start_reminder_ticket(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.project_start_reminder_ticket(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.enqueue_project_start_reminder(p_ticket uuid, p_payload jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE p public.projects%ROWTYPE; e public.project_start_reminder_events%ROWTYPE; recipient text; expected_key text;
BEGIN
 SELECT * INTO e FROM public.project_start_reminder_events WHERE ticket=p_ticket FOR UPDATE;
 IF NOT FOUND OR e.queued_at IS NOT NULL OR e.expires_at<=now() THEN RETURN false; END IF;
 SELECT * INTO p FROM public.projects WHERE id=e.project_id FOR UPDATE;
 IF public.project_start_reminder_ticket(p_ticket) IS NULL THEN RETURN false; END IF;
 SELECT lower(trim(email)) INTO recipient FROM public.profiles WHERE id=p.owner_id;
 expected_key := 'project-start-reminder-' || p.id::text || '-' || p.start_date::text;
 IF recipient IS NULL OR recipient='' OR p_payload->>'to' IS DISTINCT FROM recipient OR p_payload->>'message_id' IS DISTINCT FROM expected_key OR p_payload->>'idempotency_key' IS DISTINCT FROM expected_key OR p_payload->>'label' IS DISTINCT FROM 'project-start-reminder' THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.suppressed_emails WHERE email=recipient) OR NOT EXISTS(SELECT 1 FROM public.email_unsubscribe_tokens WHERE email=recipient AND token=p_payload->>'unsubscribe_token' AND used_at IS NULL) THEN RETURN false; END IF;
 INSERT INTO public.email_send_log(message_id,template_name,recipient_email,status) VALUES(expected_key,'project-start-reminder',recipient,'pending');
 PERFORM public.enqueue_email(queue_name := 'transactional_emails',payload := p_payload);
 UPDATE public.project_start_reminder_events SET queued_at=now() WHERE ticket=p_ticket;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.enqueue_project_start_reminder(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_project_start_reminder(uuid,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.dispatch_project_start_reminders()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE p record; dispatch_ticket uuid; local_now timestamp := now() AT TIME ZONE 'Europe/Stockholm';
BEGIN
 IF extract(hour FROM local_now) <> 14 THEN RETURN; END IF;
 FOR p IN SELECT id,start_date FROM public.projects WHERE active=false AND stripe_subscription_id IS NULL AND site_brand='byggliggaren' AND start_date=local_now::date+1
 LOOP
 INSERT INTO public.project_start_reminder_events(project_id,start_date) VALUES(p.id,p.start_date) ON CONFLICT DO NOTHING RETURNING ticket INTO dispatch_ticket;
 IF dispatch_ticket IS NOT NULL THEN
 PERFORM net.http_post(url := 'https://project--ca279a98-57d0-4a6f-8a70-6bae21c10c38.lovable.app/lovable/email/transactional/send', headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||dispatch_ticket::text), body := jsonb_build_object('templateName','project-start-reminder'));
 END IF;
 END LOOP;
END; $$;
REVOKE ALL ON FUNCTION public.dispatch_project_start_reminders() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_project_start_reminders() TO service_role;