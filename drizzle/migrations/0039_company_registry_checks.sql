CREATE TABLE public.company_registry_checks (
  company_id uuid PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  org_hash text NOT NULL,
  status text NOT NULL CHECK (status IN ('clear','warning','not_found','not_checkable','error')),
  registered_name text,
  f_skatt text,
  company_status text,
  bolagsverket_status text,
  employer_status text,
  vat_status text,
  warnings text[] NOT NULL DEFAULT '{}',
  notes text[] NOT NULL DEFAULT '{}',
  checked_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.company_registry_checks TO authenticated;
GRANT ALL ON public.company_registry_checks TO service_role;
ALTER TABLE public.company_registry_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "project members read registry checks" ON public.company_registry_checks
  FOR SELECT TO authenticated
  USING (public.is_project_member(auth.uid(), project_id) OR public.is_project_viewer(auth.uid(), project_id));
CREATE INDEX company_registry_checks_project_idx ON public.company_registry_checks(project_id);