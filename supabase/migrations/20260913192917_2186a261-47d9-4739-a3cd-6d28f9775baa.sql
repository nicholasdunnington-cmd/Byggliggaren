CREATE TABLE public.company_leads (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name text NOT NULL,
  email text,
  website text,
  phone text,
  city text,
  region text,
  industry text,
  size_hint text,
  source_url text,
  status text NOT NULL DEFAULT 'new',
  notes text,
  last_emailed_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX company_leads_email_key ON public.company_leads (lower(email)) WHERE email IS NOT NULL;
CREATE INDEX company_leads_created_at_idx ON public.company_leads (created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_leads TO authenticated;
GRANT ALL ON public.company_leads TO service_role;

ALTER TABLE public.company_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage company leads"
ON public.company_leads FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_company_leads_updated_at
BEFORE UPDATE ON public.company_leads
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();