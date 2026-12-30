ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS is_review BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_review BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.admin_review_visitors (
  visitor_id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_review_visitors TO authenticated;
GRANT ALL ON public.admin_review_visitors TO service_role;

ALTER TABLE public.admin_review_visitors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage review visitors" ON public.admin_review_visitors;
CREATE POLICY "Admins can manage review visitors"
  ON public.admin_review_visitors
  FOR ALL
  TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));