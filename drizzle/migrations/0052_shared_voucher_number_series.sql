CREATE OR REPLACE FUNCTION public.assign_voucher_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- One shared series for every writer: serialize, then take the next number.
  PERFORM pg_advisory_xact_lock(hashtext('bookkeeping_voucher_number_assign'));
  SELECT COALESCE(MAX(voucher_number), 0) + 1 INTO NEW.voucher_number FROM public.bookkeeping_vouchers;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_voucher_number() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.bookkeeping_vouchers ALTER COLUMN voucher_number SET DEFAULT 0;
COMMENT ON COLUMN public.bookkeeping_vouchers.voucher_number IS 'Assigned by trigger assign_voucher_number on insert; any supplied value is ignored.';

ALTER TABLE public.bookkeeping_vouchers
  ADD CONSTRAINT bookkeeping_vouchers_voucher_number_key UNIQUE (voucher_number);

CREATE TRIGGER assign_voucher_number
  BEFORE INSERT ON public.bookkeeping_vouchers
  FOR EACH ROW EXECUTE FUNCTION public.assign_voucher_number();