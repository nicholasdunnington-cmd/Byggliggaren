CREATE TABLE public.page_speed_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  page text NOT NULL,
  url text NOT NULL,
  status int,
  ttfb_ms int,
  total_ms int,
  bytes int,
  source text NOT NULL DEFAULT 'manual'
);
GRANT SELECT ON public.page_speed_checks TO authenticated;
GRANT ALL ON public.page_speed_checks TO service_role;
ALTER TABLE public.page_speed_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read speed checks" ON public.page_speed_checks FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX page_speed_checks_created_idx ON public.page_speed_checks (created_at DESC);