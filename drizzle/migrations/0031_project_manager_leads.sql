CREATE TABLE public.pm_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cfar_nr bigint UNIQUE,
  name text NOT NULL,
  company_name text,
  org_nr text,
  email text,
  phone text,
  city text,
  role text NOT NULL DEFAULT 'ka',
  source text NOT NULL DEFAULT 'manuell',
  status text NOT NULL DEFAULT 'ny',
  notes text,
  contacted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pm_leads TO authenticated;
GRANT ALL ON public.pm_leads TO service_role;
ALTER TABLE public.pm_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage pm leads" ON public.pm_leads FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));