CREATE TABLE public.bookkeeping_bank_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_number text NOT NULL DEFAULT '1931',
  booking_date date NOT NULL,
  description text NOT NULL,
  amount numeric(14,2) NOT NULL,
  balance numeric(14,2),
  fingerprint text NOT NULL UNIQUE,
  voucher_id uuid REFERENCES public.bookkeeping_vouchers(id) ON DELETE SET NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookkeeping_bank_rows TO authenticated;
GRANT ALL ON public.bookkeeping_bank_rows TO service_role;
ALTER TABLE public.bookkeeping_bank_rows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage bank rows" ON public.bookkeeping_bank_rows
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE INDEX bookkeeping_bank_rows_date_idx ON public.bookkeeping_bank_rows (booking_date);