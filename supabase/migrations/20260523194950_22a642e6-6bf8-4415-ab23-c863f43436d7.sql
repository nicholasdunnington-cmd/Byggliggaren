
-- Fix infinite recursion between projects and project_members policies

CREATE OR REPLACE FUNCTION public.is_project_owner(_user uuid, _project uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.projects p WHERE p.id = _project AND p.owner_id = _user);
$$;

CREATE OR REPLACE FUNCTION public.user_has_project_membership(_user uuid, _project uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_members m
    WHERE m.project_id = _project AND m.user_id = _user AND m.accepted_at IS NOT NULL
  );
$$;

DROP POLICY IF EXISTS "member read projects" ON public.projects;
CREATE POLICY "member read projects" ON public.projects
FOR SELECT USING (public.user_has_project_membership(auth.uid(), id));

DROP POLICY IF EXISTS "owner manage project_members" ON public.project_members;
CREATE POLICY "owner manage project_members" ON public.project_members
FOR ALL
USING (public.is_project_owner(auth.uid(), project_id) OR public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.is_project_owner(auth.uid(), project_id) OR public.has_role(auth.uid(), 'admin'::app_role));
