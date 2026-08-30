CREATE TABLE public.revenue_journals (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  period_month date NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'draft',
  gross_amount integer NOT NULL DEFAULT 0,
  vat_amount integer NOT NULL DEFAULT 0,
  net_amount integer NOT NULL DEFAULT 0,
  stripe_fees integer NOT NULL DEFAULT 0,
  stripe_net integer NOT NULL DEFAULT 0,
  invoice_count integer NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'sek',
  stripe_evidence jsonb,
  accounts jsonb,
  voucher_id uuid REFERENCES public.bookkeeping_vouchers(id) ON DELETE SET NULL,
  voucher_number integer,
  posted_at timestamptz,
  posted_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.revenue_journals TO authenticated;
GRANT ALL ON public.revenue_journals TO service_role;
ALTER TABLE public.revenue_journals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage revenue journals" ON public.revenue_journals
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_revenue_journals_updated_at
  BEFORE UPDATE ON public.revenue_journals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.revenue_journal_invoices (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  journal_id uuid NOT NULL REFERENCES public.revenue_journals(id) ON DELETE CASCADE,
  receipt_id uuid NOT NULL UNIQUE,
  receipt_number text,
  gross_amount integer NOT NULL DEFAULT 0,
  vat_amount integer NOT NULL DEFAULT 0,
  net_amount integer NOT NULL DEFAULT 0,
  paid_at timestamptz,
  stripe_invoice_id text,
  stripe_reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.revenue_journal_invoices TO authenticated;
GRANT ALL ON public.revenue_journal_invoices TO service_role;
ALTER TABLE public.revenue_journal_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage revenue journal invoices" ON public.revenue_journal_invoices
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_revenue_journal_invoices_journal ON public.revenue_journal_invoices(journal_id);