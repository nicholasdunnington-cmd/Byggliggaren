-- 1. Projektinställning: påminnelse om utcheckning (på som standard). Tom tid = varumärkets standardtid.
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS checkout_reminder_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS checkout_reminder_time text;
ALTER TABLE public.projects ADD CONSTRAINT projects_checkout_reminder_time_format
  CHECK (checkout_reminder_time IS NULL OR checkout_reminder_time ~ '^([01][0-9]|2[0-3]):(00|15|30|45)$');

-- 2. Telefoner som valt att få påminnelse. Endast servern läser och skriver.
CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  lang text NOT NULL DEFAULT 'sv',
  reminded_check_in_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (endpoint, project_id)
);
CREATE INDEX push_subscriptions_project_idx ON public.push_subscriptions(project_id);
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Vilka projekt som fått dagens "kvar incheckade"-notis, så att den bara skapas en gång per dag.
CREATE TABLE public.checkout_reminder_runs (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  run_date date NOT NULL,
  still_in integer NOT NULL DEFAULT 0,
  pushes_sent integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, run_date)
);
GRANT ALL ON public.checkout_reminder_runs TO service_role;
ALTER TABLE public.checkout_reminder_runs ENABLE ROW LEVEL SECURITY;

-- 3. Notiser i appen
CREATE TABLE public.user_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  url text NOT NULL DEFAULT '/projekt',
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX user_notifications_user_idx ON public.user_notifications(user_id, created_at DESC);
GRANT SELECT ON public.user_notifications TO authenticated;
GRANT UPDATE (read_at) ON public.user_notifications TO authenticated;
GRANT ALL ON public.user_notifications TO service_role;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own notifications" ON public.user_notifications
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "users mark own notifications read" ON public.user_notifications
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Skapar en notis. Flera händelser av samma slag inom tio minuter slås ihop till en oläst notis.
CREATE OR REPLACE FUNCTION public.notify_user(_user uuid, _project uuid, _kind text, _title text, _body text, _url text, _merged_title text DEFAULT NULL, _merged_body text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE existing uuid;
BEGIN
  IF _user IS NULL THEN RETURN; END IF;
  IF _merged_title IS NOT NULL THEN
    SELECT id INTO existing FROM public.user_notifications
     WHERE user_id = _user AND kind = _kind AND project_id IS NOT DISTINCT FROM _project
       AND read_at IS NULL AND created_at > now() - interval '10 minutes'
     ORDER BY created_at DESC LIMIT 1;
    IF existing IS NOT NULL THEN
      UPDATE public.user_notifications SET title = _merged_title, body = coalesce(_merged_body, ''), created_at = now() WHERE id = existing;
      RETURN;
    END IF;
  END IF;
  INSERT INTO public.user_notifications(user_id, project_id, kind, title, body, url)
  VALUES (_user, _project, _kind, left(_title, 200), left(coalesce(_body, ''), 400), coalesce(_url, '/projekt'));
END; $$;
REVOKE EXECUTE ON FUNCTION public.notify_user(uuid, uuid, text, text, text, text, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notify_user(uuid, uuid, text, text, text, text, text, text) TO service_role;

-- Notis till projektets ägare och accepterade administratörer.
CREATE OR REPLACE FUNCTION public.notify_project_admins(_project uuid, _kind text, _title text, _body text, _url text, _except uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE u uuid;
BEGIN
  FOR u IN
    SELECT owner_id FROM public.projects WHERE id = _project AND owner_id IS NOT NULL
    UNION
    SELECT user_id FROM public.project_members WHERE project_id = _project AND user_id IS NOT NULL AND accepted_at IS NOT NULL AND role = 'admin'
  LOOP
    IF u IS DISTINCT FROM _except THEN PERFORM public.notify_user(u, _project, _kind, _title, _body, _url); END IF;
  END LOOP;
END; $$;
REVOKE EXECUTE ON FUNCTION public.notify_project_admins(uuid, text, text, text, text, uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notify_project_admins(uuid, text, text, text, text, uuid) TO service_role;

-- Inbjudan till projekt och accepterad inbjudan
CREATE OR REPLACE FUNCTION public.notify_project_member_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE pname text; powner uuid; target uuid;
BEGIN
  BEGIN
    SELECT name, owner_id INTO pname, powner FROM public.projects WHERE id = NEW.project_id;
    IF pname IS NULL THEN RETURN NEW; END IF;
    IF TG_OP = 'INSERT' THEN
      target := NEW.user_id;
      IF target IS NULL AND coalesce(NEW.invited_email, '') <> '' THEN
        SELECT id INTO target FROM public.profiles WHERE lower(email) = lower(NEW.invited_email) LIMIT 1;
      END IF;
      IF target IS NOT NULL AND target IS DISTINCT FROM auth.uid() AND NEW.accepted_at IS NULL THEN
        PERFORM public.notify_user(target, NEW.project_id, 'inbjudan', 'Du har bjudits in till ' || pname, 'Öppna dina projekt för att tacka ja.', '/projekt');
      END IF;
    ELSIF OLD.accepted_at IS NULL AND NEW.accepted_at IS NOT NULL AND powner IS DISTINCT FROM auth.uid() THEN
      PERFORM public.notify_user(powner, NEW.project_id, 'inbjudan_accepterad', coalesce(nullif(NEW.invited_email, ''), 'En kollega') || ' har tackat ja', 'Inbjudan till ' || pname || ' är accepterad.', '/projects/' || NEW.project_id || '/access');
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NEW;
END; $$;
CREATE TRIGGER project_members_notify AFTER INSERT OR UPDATE OF accepted_at ON public.project_members
  FOR EACH ROW EXECUTE FUNCTION public.notify_project_member_change();

-- Föreslagna ändringar av en persons uppgifter som väntar på granskning
CREATE OR REPLACE FUNCTION public.notify_completion_request()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE ename text;
BEGIN
  BEGIN
    IF NEW.status = 'pending' THEN
      SELECT name INTO ename FROM public.employees WHERE id = NEW.employee_id;
      PERFORM public.notify_project_admins(NEW.project_id, 'komplettering', coalesce(ename, 'En person') || ' vill ändra sina uppgifter', 'Granska förslaget under Personal.', '/projects/' || NEW.project_id || '/team');
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NEW;
END; $$;
CREATE TRIGGER worker_completion_requests_notify AFTER INSERT ON public.worker_completion_requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_completion_request();

-- Inloggat konto som hör till en person i Restaurangbokens personallista (samma regel som Mina pass).
CREATE OR REPLACE FUNCTION public.employee_user_id(_employee uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT pr.id FROM public.employees e
  JOIN public.companies c ON c.id = e.company_id
  JOIN public.projects p ON p.id = c.project_id
  JOIN public.profiles pr ON lower(pr.email) = lower(e.email)
  WHERE e.id = _employee AND p.site_brand = 'personalloggen' AND coalesce(e.email, '') <> ''
  LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.employee_user_id(uuid) FROM public, anon, authenticated;

-- Publicerade, ändrade och borttagna pass
CREATE OR REPLACE FUNCTION public.notify_shift_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.shifts; pname text; target uuid; label text; ttl text;
BEGIN
  BEGIN
    IF TG_OP = 'DELETE' THEN
      IF NOT OLD.published OR OLD.shift_date < current_date THEN RETURN OLD; END IF;
      r := OLD; ttl := 'Pass borttaget';
    ELSE
      IF NOT NEW.published OR NEW.shift_date < current_date THEN RETURN NEW; END IF;
      r := NEW;
      IF TG_OP = 'INSERT' OR NOT OLD.published THEN ttl := 'Nytt pass';
      ELSIF OLD.shift_date IS DISTINCT FROM NEW.shift_date OR OLD.start_time IS DISTINCT FROM NEW.start_time
         OR OLD.end_time IS DISTINCT FROM NEW.end_time OR OLD.employee_id IS DISTINCT FROM NEW.employee_id THEN ttl := 'Ändrat pass';
      ELSE RETURN NEW;
      END IF;
    END IF;
    SELECT name INTO pname FROM public.projects WHERE id = r.project_id;
    target := public.employee_user_id(r.employee_id);
    IF pname IS NOT NULL AND target IS NOT NULL AND target IS DISTINCT FROM auth.uid() THEN
      label := to_char(r.shift_date, 'DD/MM') || ' kl. ' || to_char(r.start_time, 'HH24:MI') || '–' || to_char(r.end_time, 'HH24:MI');
      PERFORM public.notify_user(target, r.project_id, 'schema', ttl || ' ' || label, pname, '/mina-pass',
        'Ditt schema har uppdaterats', 'Flera pass har lagts till eller ändrats på ' || pname || '.');
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER shifts_notify AFTER INSERT OR UPDATE OR DELETE ON public.shifts
  FOR EACH ROW EXECUTE FUNCTION public.notify_shift_change();

-- Godkända timmar
CREATE OR REPLACE FUNCTION public.notify_timesheet_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE pname text; target uuid;
BEGIN
  BEGIN
    IF NEW.approved_at IS NOT NULL AND (TG_OP = 'INSERT' OR OLD.approved_at IS NULL OR OLD.approved_hours IS DISTINCT FROM NEW.approved_hours) THEN
      SELECT name INTO pname FROM public.projects WHERE id = NEW.project_id;
      target := public.employee_user_id(NEW.employee_id);
      IF pname IS NOT NULL AND target IS NOT NULL AND target IS DISTINCT FROM auth.uid() THEN
        PERFORM public.notify_user(target, NEW.project_id, 'timmar',
          'Dina timmar vecka ' || to_char(NEW.week_start, 'IW') || ' är godkända',
          trim(to_char(coalesce(NEW.approved_hours, 0), 'FM990D0')) || ' timmar · ' || pname, '/mina-pass');
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NEW;
END; $$;
CREATE TRIGGER timesheet_approvals_notify AFTER INSERT OR UPDATE ON public.timesheet_approvals
  FOR EACH ROW EXECUTE FUNCTION public.notify_timesheet_approval();

REVOKE EXECUTE ON FUNCTION public.notify_project_member_change() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_completion_request() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_shift_change() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_timesheet_approval() FROM public, anon, authenticated;