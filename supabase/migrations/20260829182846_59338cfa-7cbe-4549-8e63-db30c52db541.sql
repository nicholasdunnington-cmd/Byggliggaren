CREATE TABLE public.bookkeeping_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_number text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  account_type text NOT NULL CHECK (account_type IN ('asset','liability','equity','revenue','expense')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookkeeping_accounts TO authenticated;
GRANT ALL ON public.bookkeeping_accounts TO service_role;
ALTER TABLE public.bookkeeping_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage accounts" ON public.bookkeeping_accounts
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.bookkeeping_vouchers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_number integer NOT NULL,
  voucher_date date NOT NULL,
  description text NOT NULL,
  attachment_path text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE SEQUENCE IF NOT EXISTS public.bookkeeping_voucher_number_seq START 1;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookkeeping_vouchers TO authenticated;
GRANT ALL ON public.bookkeeping_vouchers TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.bookkeeping_voucher_number_seq TO authenticated, service_role;
ALTER TABLE public.bookkeeping_vouchers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage vouchers" ON public.bookkeeping_vouchers
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.bookkeeping_voucher_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid NOT NULL REFERENCES public.bookkeeping_vouchers(id) ON DELETE CASCADE,
  account_number text NOT NULL REFERENCES public.bookkeeping_accounts(account_number),
  debit numeric NOT NULL DEFAULT 0,
  credit numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookkeeping_voucher_lines TO authenticated;
GRANT ALL ON public.bookkeeping_voucher_lines TO service_role;
ALTER TABLE public.bookkeeping_voucher_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage voucher lines" ON public.bookkeeping_voucher_lines
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.bookkeeping_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookkeeping_templates TO authenticated;
GRANT ALL ON public.bookkeeping_templates TO service_role;
ALTER TABLE public.bookkeeping_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage templates" ON public.bookkeeping_templates
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.bookkeeping_template_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.bookkeeping_templates(id) ON DELETE CASCADE,
  account_number text NOT NULL REFERENCES public.bookkeeping_accounts(account_number),
  is_debit boolean NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookkeeping_template_lines TO authenticated;
GRANT ALL ON public.bookkeeping_template_lines TO service_role;
ALTER TABLE public.bookkeeping_template_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage template lines" ON public.bookkeeping_template_lines
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));