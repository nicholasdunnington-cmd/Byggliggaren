
-- Table
CREATE TABLE public.project_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  invited_email text NOT NULL,
  user_id uuid,
  role text NOT NULL DEFAULT 'admin',
  invited_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  UNIQUE (project_id, invited_email)
);

CREATE INDEX project_members_user_idx ON public.project_members(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX project_members_email_idx ON public.project_members(lower(invited_email));

ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;

-- Membership helper (security definer to avoid recursion in RLS)
CREATE OR REPLACE FUNCTION public.is_project_member(_user uuid, _project uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = _project AND p.owner_id = _user
  ) OR EXISTS (
    SELECT 1 FROM public.project_members m
    WHERE m.project_id = _project AND m.user_id = _user AND m.accepted_at IS NOT NULL
  );
$$;

-- RLS for project_members
CREATE POLICY "owner manage project_members" ON public.project_members
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_members.project_id AND p.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_members.project_id AND p.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "members read own membership" ON public.project_members
  FOR SELECT
  USING (
    user_id = auth.uid()
    OR lower(invited_email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

-- Extend access for co-admins on existing tables
CREATE POLICY "member read projects" ON public.projects
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.project_members m
      WHERE m.project_id = projects.id AND m.user_id = auth.uid() AND m.accepted_at IS NOT NULL
    )
  );

CREATE POLICY "member read companies via membership" ON public.companies
  FOR SELECT USING (public.is_project_member(auth.uid(), project_id));
CREATE POLICY "member insert companies via membership" ON public.companies
  FOR INSERT WITH CHECK (public.is_project_member(auth.uid(), project_id));
CREATE POLICY "member update companies via membership" ON public.companies
  FOR UPDATE USING (public.is_project_member(auth.uid(), project_id));
CREATE POLICY "member delete companies via membership" ON public.companies
  FOR DELETE USING (public.is_project_member(auth.uid(), project_id));

CREATE POLICY "member read employees via membership" ON public.employees
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.companies c WHERE c.id = employees.company_id AND public.is_project_member(auth.uid(), c.project_id))
  );
CREATE POLICY "member insert employees via membership" ON public.employees
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.companies c WHERE c.id = employees.company_id AND public.is_project_member(auth.uid(), c.project_id))
  );
CREATE POLICY "member update employees via membership" ON public.employees
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.companies c WHERE c.id = employees.company_id AND public.is_project_member(auth.uid(), c.project_id))
  );
CREATE POLICY "member delete employees via membership" ON public.employees
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.companies c WHERE c.id = employees.company_id AND public.is_project_member(auth.uid(), c.project_id))
  );

CREATE POLICY "member read check_ins via membership" ON public.check_ins
  FOR SELECT USING (public.is_project_member(auth.uid(), project_id));

CREATE POLICY "member read check_in_audits via membership" ON public.check_in_audits
  FOR SELECT USING (public.is_project_member(auth.uid(), project_id));

-- Update RPCs to authorise members too
CREATE OR REPLACE FUNCTION public.add_check_in(_project_id uuid, _employee_id uuid, _ts timestamp with time zone, _type text, _reason text)
 RETURNS check_ins
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_row public.check_ins;
  v_emp_project uuid;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _type NOT IN ('in','out') THEN
    RAISE EXCEPTION 'Invalid type: must be in or out';
  END IF;

  IF NOT public.is_project_member(v_user, _project_id)
     AND NOT public.has_role(v_user, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT c.project_id INTO v_emp_project
  FROM public.employees e
  JOIN public.companies c ON c.id = e.company_id
  WHERE e.id = _employee_id;

  IF v_emp_project IS NULL OR v_emp_project <> _project_id THEN
    RAISE EXCEPTION 'Employee does not belong to this project';
  END IF;

  INSERT INTO public.check_ins(project_id, employee_id, ts, type)
  VALUES (_project_id, _employee_id, _ts, _type)
  RETURNING * INTO v_row;

  INSERT INTO public.check_in_audits(check_in_id, project_id, edited_by, old_ts, new_ts, old_type, new_type, reason, action)
  VALUES (v_row.id, _project_id, v_user, NULL, _ts, NULL, _type, COALESCE(_reason,''), 'create');

  RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION public.edit_check_in(_check_in_id uuid, _new_ts timestamp with time zone, _new_type text, _reason text)
 RETURNS check_ins
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_row public.check_ins;
  v_old_ts timestamptz;
  v_old_type text;
  v_project uuid;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _new_type NOT IN ('in', 'out') THEN
    RAISE EXCEPTION 'Invalid type: must be in or out';
  END IF;

  SELECT c.ts, c.type, c.project_id INTO v_old_ts, v_old_type, v_project
  FROM public.check_ins c WHERE c.id = _check_in_id;

  IF v_project IS NULL THEN
    RAISE EXCEPTION 'Check-in not found';
  END IF;

  IF NOT public.is_project_member(v_user, v_project)
     AND NOT public.has_role(v_user, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF v_old_ts = _new_ts AND v_old_type = _new_type THEN
    SELECT * INTO v_row FROM public.check_ins WHERE id = _check_in_id;
    RETURN v_row;
  END IF;

  UPDATE public.check_ins SET ts = _new_ts, type = _new_type
  WHERE id = _check_in_id RETURNING * INTO v_row;

  INSERT INTO public.check_in_audits(check_in_id, project_id, edited_by, old_ts, new_ts, old_type, new_type, reason)
  VALUES (_check_in_id, v_project, v_user, v_old_ts, _new_ts, v_old_type, _new_type, COALESCE(_reason, ''));

  RETURN v_row;
END;
$function$;

-- Claim invites for the current authenticated user
CREATE OR REPLACE FUNCTION public.claim_project_invites()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_email text := lower(COALESCE(auth.jwt() ->> 'email', ''));
  v_count integer;
BEGIN
  IF v_user IS NULL OR v_email = '' THEN
    RETURN 0;
  END IF;
  UPDATE public.project_members
  SET user_id = v_user, accepted_at = COALESCE(accepted_at, now())
  WHERE lower(invited_email) = v_email AND (user_id IS NULL OR user_id = v_user);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- Auto-claim invites for newly registered users
CREATE OR REPLACE FUNCTION public.auto_claim_invites_for_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.project_members
  SET user_id = NEW.id, accepted_at = COALESCE(accepted_at, now())
  WHERE lower(invited_email) = lower(NEW.email) AND user_id IS NULL;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_claim_invites ON auth.users;
CREATE TRIGGER on_auth_user_created_claim_invites
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.auto_claim_invites_for_new_user();
