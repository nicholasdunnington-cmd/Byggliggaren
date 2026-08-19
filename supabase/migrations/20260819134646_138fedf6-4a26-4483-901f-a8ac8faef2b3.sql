-- Restrict full membership rights to admin members only
CREATE OR REPLACE FUNCTION public.is_project_member(_user uuid, _project uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = _project AND p.owner_id = _user
  ) OR EXISTS (
    SELECT 1 FROM public.project_members m
    WHERE m.project_id = _project AND m.user_id = _user
      AND m.accepted_at IS NOT NULL
      AND m.role <> 'viewer'
  );
$$;

-- Read-only membership (any accepted member, including viewers)
CREATE OR REPLACE FUNCTION public.is_project_viewer(_user uuid, _project uuid)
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

DROP POLICY IF EXISTS "viewer read projects" ON public.projects;
CREATE POLICY "viewer read projects" ON public.projects
  FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), projects.id));

DROP POLICY IF EXISTS "viewer read companies" ON public.companies;
CREATE POLICY "viewer read companies" ON public.companies
  FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), project_id));

DROP POLICY IF EXISTS "viewer read employees" ON public.employees;
CREATE POLICY "viewer read employees" ON public.employees
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.companies c
    WHERE c.id = employees.company_id
      AND public.is_project_viewer(auth.uid(), c.project_id)
  ));

DROP POLICY IF EXISTS "viewer read check_ins" ON public.check_ins;
CREATE POLICY "viewer read check_ins" ON public.check_ins
  FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), project_id));