CREATE OR REPLACE FUNCTION public.assign_receipt_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_num integer;
BEGIN
  IF NEW.receipt_number IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('receipt_number_assign'));
    SELECT COALESCE(MAX((substring(receipt_number from 2))::integer), 1000) + 1
      INTO next_num
      FROM public.receipts
     WHERE receipt_number ~ '^A[0-9]+$';
    NEW.receipt_number := 'A' || next_num::text;
  END IF;
  RETURN NEW;
END;
$$;

UPDATE public.receipts SET receipt_number = 'A1003' WHERE receipt_number = 'A1004';