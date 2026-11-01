CREATE TABLE public.scheduled_hook_tickets (ticket uuid PRIMARY KEY DEFAULT gen_random_uuid(), path text NOT NULL, expires_at timestamptz NOT NULL DEFAULT now()+interval '5 minutes', consumed_at timestamptz);
GRANT ALL ON public.scheduled_hook_tickets TO service_role;
ALTER TABLE public.scheduled_hook_tickets ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.dispatch_scheduled_hook(_path text) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE t uuid; request_id bigint;
BEGIN
 IF _path NOT IN ('auto-blog','auto-checkout','expire-projects','indexnow','speed-check','send-activation-reminders','send-project-activation-reminders','send-renewal-reminders','bokio-quarter-reminder') THEN RAISE EXCEPTION 'Unknown scheduled hook'; END IF;
 INSERT INTO public.scheduled_hook_tickets(path) VALUES(_path) RETURNING ticket INTO t;
 SELECT net.http_post(url:='https://project--ca279a98-57d0-4a6f-8a70-6bae21c10c38.lovable.app/api/public/hooks/'||_path, headers:=jsonb_build_object('Content-Type','application/json','x-scheduler-ticket',t::text),body:='{}'::jsonb) INTO request_id;
 RETURN request_id;
END; $$;
CREATE FUNCTION public.consume_scheduled_hook_ticket(_ticket uuid,_path text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 UPDATE public.scheduled_hook_tickets SET consumed_at=clock_timestamp() WHERE ticket=_ticket AND path=_path AND expires_at>now() AND consumed_at IS NULL;
 RETURN FOUND;
END; $$;
REVOKE ALL ON FUNCTION public.dispatch_scheduled_hook(text),public.consume_scheduled_hook_ticket(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_scheduled_hook(text),public.consume_scheduled_hook_ticket(uuid,text) TO service_role;
DO $$ DECLARE f record; BEGIN
 FOR f IN SELECT p.oid::regprocedure signature FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND (p.prorettype='trigger'::regtype OR p.proname='email_queue_dispatch') LOOP
 EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated',f.signature);
 EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role',f.signature);
 END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public.add_check_in(uuid,uuid,timestamptz,text,text), public.edit_check_in(uuid,timestamptz,text,text),public.claim_project_invites(),public.has_role(uuid,public.app_role),public.is_project_member(uuid,uuid),public.is_project_owner(uuid,uuid),public.is_project_viewer(uuid,uuid),public.user_has_project_membership(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.add_check_in(uuid,uuid,timestamptz,text,text), public.edit_check_in(uuid,timestamptz,text,text),public.claim_project_invites(),public.has_role(uuid,public.app_role),public.is_project_member(uuid,uuid),public.is_project_owner(uuid,uuid),public.is_project_viewer(uuid,uuid),public.user_has_project_membership(uuid,uuid) TO authenticated,service_role;