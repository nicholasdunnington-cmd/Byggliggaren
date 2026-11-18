CREATE TABLE public.trade_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cfar_nr bigint UNIQUE,
  name text NOT NULL,
  company_name text,
  org_nr text,
  email text,
  phone text,
  street text,
  post_nr text,
  city text,
  kommun text,
  lan text,
  sni text,
  employees_class integer,
  email_blocked boolean NOT NULL DEFAULT false,
  phone_blocked boolean NOT NULL DEFAULT false,
  enriched_at timestamptz,
  status text NOT NULL DEFAULT 'ny',
  notes text,
  contacted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trade_leads TO authenticated;
GRANT ALL ON public.trade_leads TO service_role;
ALTER TABLE public.trade_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage trade leads" ON public.trade_leads FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX trade_leads_pending_enrich_idx ON public.trade_leads (employees_class DESC NULLS LAST) WHERE enriched_at IS NULL AND cfar_nr IS NOT NULL;
CREATE INDEX trade_leads_status_idx ON public.trade_leads (status);
CREATE INDEX trade_leads_lan_idx ON public.trade_leads (lan);
CREATE INDEX trade_leads_sni_idx ON public.trade_leads (sni);