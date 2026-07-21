
-- Sequential human-readable receipt numbers starting at A1001
ALTER TABLE public.receipts ADD COLUMN IF NOT EXISTS receipt_number text UNIQUE;

CREATE SEQUENCE IF NOT EXISTS public.receipt_number_seq START WITH 1001 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION public.assign_receipt_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.receipt_number IS NULL THEN
    NEW.receipt_number := 'A' || nextval('public.receipt_number_seq')::text;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_receipt_number ON public.receipts;
CREATE TRIGGER set_receipt_number
  BEFORE INSERT ON public.receipts
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_receipt_number();
