ALTER TABLE public.bookkeeping_vouchers
  ADD COLUMN voucher_type text NOT NULL DEFAULT 'lopande'
  CONSTRAINT bookkeeping_vouchers_type_check CHECK (voucher_type IN ('lopande', 'moms', 'bokslut'));

INSERT INTO public.bookkeeping_accounts (account_number, name, account_type) VALUES
  ('1630', 'Skattekonto', 'asset'),
  ('2091', 'Balanserat resultat', 'equity'),
  ('2098', 'Vinst eller förlust från föregående år', 'equity'),
  ('2099', 'Årets resultat', 'equity'),
  ('2510', 'Skatteskulder', 'liability'),
  ('3740', 'Öres- och kronutjämning', 'revenue'),
  ('8910', 'Skatt på årets resultat', 'expense'),
  ('8999', 'Årets resultat', 'expense')
ON CONFLICT (account_number) DO NOTHING;

CREATE TABLE public.bookkeeping_annual_reports (
  fiscal_year text PRIMARY KEY CHECK (fiscal_year ~ '^[0-9]{4}$'),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookkeeping_annual_reports TO authenticated;
GRANT ALL ON public.bookkeeping_annual_reports TO service_role;

ALTER TABLE public.bookkeeping_annual_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage annual reports" ON public.bookkeeping_annual_reports
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));