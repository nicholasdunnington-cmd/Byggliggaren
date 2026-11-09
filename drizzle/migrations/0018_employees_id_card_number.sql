ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS id_card_number text NOT NULL DEFAULT '';
ALTER TABLE public.employees ADD CONSTRAINT employees_id_card_number_length CHECK (char_length(id_card_number) <= 40);
COMMENT ON COLUMN public.employees.id_card_number IS 'Optional card number for the customer''s internal follow-up; not required by the attendance register.';