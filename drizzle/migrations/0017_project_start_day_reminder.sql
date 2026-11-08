ALTER TABLE public.project_start_reminder_events ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'day_before';
ALTER TABLE public.project_start_reminder_events DROP CONSTRAINT IF EXISTS project_start_reminder_events_kind_check;
ALTER TABLE public.project_start_reminder_events ADD CONSTRAINT project_start_reminder_events_kind_check CHECK (kind IN ('day_before','start_day'));
ALTER TABLE public.project_start_reminder_events DROP CONSTRAINT project_start_reminder_events_pkey;
ALTER TABLE public.project_start_reminder_events ADD CONSTRAINT project_start_reminder_events_pkey PRIMARY KEY (project_id, start_date, kind);

CREATE OR REPLACE FUNCTION public.project_start_reminder_ticket(p_ticket uuid)
RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT e.project_id FROM public.project_start_reminder_events e JOIN public.projects p ON p.id=e.project_id
 WHERE e.ticket=p_ticket AND e.expires_at>now() AND e.queued_at IS NULL AND p.active=false AND p.stripe_subscription_id IS NULL AND p.site_brand='byggliggaren'
 AND p.start_date=e.start_date
 AND (
  (e.kind='day_before' AND p.start_date=(now() AT TIME ZONE 'Europe/Stockholm')::date+1 AND extract(hour FROM now() AT TIME ZONE 'Europe/Stockholm')=14)
  OR (e.kind='start_day' AND p.start_date=(now() AT TIME ZONE 'Europe/Stockholm')::date AND extract(hour FROM now() AT TIME ZONE 'Europe/Stockholm')=6)
 );
$$;
REVOKE ALL ON FUNCTION public.project_start_reminder_ticket(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.project_start_reminder_ticket(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.project_start_reminder_ticket_kind(p_ticket uuid)
RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT e.kind FROM public.project_start_reminder_events e
 WHERE e.ticket=p_ticket AND public.project_start_reminder_ticket(p_ticket) IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.project_start_reminder_ticket_kind(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.project_start_reminder_ticket_kind(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.enqueue_project_start_reminder(p_ticket uuid, p_payload jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE p public.projects%ROWTYPE; e public.project_start_reminder_events%ROWTYPE; recipient text; expected_key text; expected_label text;
BEGIN
 SELECT * INTO e FROM public.project_start_reminder_events WHERE ticket=p_ticket FOR UPDATE;
 IF NOT FOUND OR e.queued_at IS NOT NULL OR e.expires_at<=now() THEN RETURN false; END IF;
 SELECT * INTO p FROM public.projects WHERE id=e.project_id FOR UPDATE;
 IF public.project_start_reminder_ticket(p_ticket) IS NULL THEN RETURN false; END IF;
 SELECT lower(trim(email)) INTO recipient FROM public.profiles WHERE id=p.owner_id;
 expected_label := CASE e.kind WHEN 'start_day' THEN 'project-start-day-reminder' ELSE 'project-start-reminder' END;
 expected_key := expected_label || '-' || p.id::text || '-' || p.start_date::text;
 IF recipient IS NULL OR recipient='' OR p_payload->>'to' IS DISTINCT FROM recipient OR p_payload->>'message_id' IS DISTINCT FROM expected_key OR p_payload->>'idempotency_key' IS DISTINCT FROM expected_key OR p_payload->>'label' IS DISTINCT FROM expected_label THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.suppressed_emails WHERE email=recipient) OR NOT EXISTS(SELECT 1 FROM public.email_unsubscribe_tokens WHERE email=recipient AND token=p_payload->>'unsubscribe_token' AND used_at IS NULL) THEN RETURN false; END IF;
 INSERT INTO public.email_send_log(message_id,template_name,recipient_email,status) VALUES(expected_key,expected_label,recipient,'pending');
 PERFORM public.enqueue_email(queue_name := 'transactional_emails',payload := p_payload);
 UPDATE public.project_start_reminder_events SET queued_at=now() WHERE ticket=p_ticket;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.enqueue_project_start_reminder(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_project_start_reminder(uuid,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.dispatch_project_start_day_reminders()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE p record; dispatch_ticket uuid; local_now timestamp := now() AT TIME ZONE 'Europe/Stockholm';
BEGIN
 IF extract(hour FROM local_now) <> 6 THEN RETURN; END IF;
 FOR p IN SELECT id,start_date FROM public.projects WHERE active=false AND stripe_subscription_id IS NULL AND site_brand='byggliggaren' AND start_date=local_now::date
 LOOP
 dispatch_ticket := NULL;
 INSERT INTO public.project_start_reminder_events(project_id,start_date,kind) VALUES(p.id,p.start_date,'start_day') ON CONFLICT DO NOTHING RETURNING ticket INTO dispatch_ticket;
 IF dispatch_ticket IS NOT NULL THEN
 PERFORM net.http_post(url := 'https://project--ca279a98-57d0-4a6f-8a70-6bae21c10c38.lovable.app/lovable/email/transactional/send', headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||dispatch_ticket::text), body := jsonb_build_object('templateName','project-start-day-reminder'));
 END IF;
 END LOOP;
END; $$;
REVOKE ALL ON FUNCTION public.dispatch_project_start_day_reminders() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_project_start_day_reminders() TO service_role;