CREATE TABLE public.project_diary_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
 entry_date date NOT NULL,
 work text NOT NULL DEFAULT '' CHECK (length(work)<=10000),
 obstacles text NOT NULL DEFAULT '' CHECK (length(obstacles)<=10000),
 weather text NOT NULL DEFAULT '' CHECK (length(weather)<=500),
 attendance jsonb NOT NULL DEFAULT '{"rows":[],"unresolved":0}'::jsonb,
 photos jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(photos)='array' AND jsonb_array_length(photos)<=3),
 created_by uuid NOT NULL,
 updated_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(project_id,entry_date)
);
GRANT SELECT, INSERT, UPDATE ON public.project_diary_entries TO authenticated;
GRANT ALL ON public.project_diary_entries TO service_role;
ALTER TABLE public.project_diary_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY diary_read ON public.project_diary_entries FOR SELECT TO authenticated USING (
 public.is_project_viewer(auth.uid(),project_id) AND EXISTS(SELECT 1 FROM public.projects p WHERE p.id=project_id AND p.site_brand='byggliggaren' AND coalesce(p.industry,'bygg')='bygg' AND ((p.documents_addon_active AND p.documents_retention_until IS NULL) OR p.documents_retention_until>now()))
);
CREATE POLICY diary_insert ON public.project_diary_entries FOR INSERT TO authenticated WITH CHECK (
 public.is_project_attendance_admin(auth.uid(),project_id) AND created_by=auth.uid() AND updated_by=auth.uid() AND EXISTS(SELECT 1 FROM public.projects p WHERE p.id=project_id AND p.site_brand='byggliggaren' AND coalesce(p.industry,'bygg')='bygg' AND p.active AND p.documents_addon_active AND p.documents_retention_until IS NULL)
);
CREATE POLICY diary_update ON public.project_diary_entries FOR UPDATE TO authenticated USING (public.is_project_attendance_admin(auth.uid(),project_id)) WITH CHECK (
 public.is_project_attendance_admin(auth.uid(),project_id) AND updated_by=auth.uid() AND EXISTS(SELECT 1 FROM public.projects p WHERE p.id=project_id AND p.site_brand='byggliggaren' AND coalesce(p.industry,'bygg')='bygg' AND p.active AND p.documents_addon_active AND p.documents_retention_until IS NULL)
);
CREATE INDEX project_diary_date ON public.project_diary_entries(project_id,entry_date DESC);
ALTER TABLE public.projects ADD COLUMN documents_addon_gross_ore integer;
COMMENT ON COLUMN public.projects.documents_addon_gross_ore IS 'Actual Stripe subscription price in ore, never inferred from current sales price. Existing subscriptions keep their immutable Stripe price.';