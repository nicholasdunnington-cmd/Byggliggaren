
CREATE TABLE public.project_logins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  ts timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.project_logins TO authenticated;
GRANT ALL ON public.project_logins TO service_role;

ALTER TABLE public.project_logins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users insert own logins for own projects"
  ON public.project_logins FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_project_member(auth.uid(), project_id)
  );

CREATE POLICY "Admins read all logins"
  ON public.project_logins FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX project_logins_project_ts_idx ON public.project_logins (project_id, ts DESC);
CREATE INDEX project_logins_user_idx ON public.project_logins (user_id);
