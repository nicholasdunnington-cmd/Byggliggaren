CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$
LANGUAGE plpgsql SET search_path = public;

CREATE TABLE public.project_auto_checkout (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  enabled boolean NOT NULL DEFAULT false,
  time_local text NOT NULL DEFAULT '18:00',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (project_id, weekday)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_auto_checkout TO authenticated;
GRANT ALL ON public.project_auto_checkout TO service_role;

ALTER TABLE public.project_auto_checkout ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project owners and members can view auto checkout settings"
ON public.project_auto_checkout FOR SELECT TO authenticated
USING (public.is_project_owner(auth.uid(), project_id) OR public.is_project_member(auth.uid(), project_id));

CREATE POLICY "Project owners and members can create auto checkout settings"
ON public.project_auto_checkout FOR INSERT TO authenticated
WITH CHECK (public.is_project_owner(auth.uid(), project_id) OR public.is_project_member(auth.uid(), project_id));

CREATE POLICY "Project owners and members can update auto checkout settings"
ON public.project_auto_checkout FOR UPDATE TO authenticated
USING (public.is_project_owner(auth.uid(), project_id) OR public.is_project_member(auth.uid(), project_id))
WITH CHECK (public.is_project_owner(auth.uid(), project_id) OR public.is_project_member(auth.uid(), project_id));

CREATE POLICY "Project owners and members can delete auto checkout settings"
ON public.project_auto_checkout FOR DELETE TO authenticated
USING (public.is_project_owner(auth.uid(), project_id) OR public.is_project_member(auth.uid(), project_id));

CREATE TRIGGER update_project_auto_checkout_updated_at
BEFORE UPDATE ON public.project_auto_checkout
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();