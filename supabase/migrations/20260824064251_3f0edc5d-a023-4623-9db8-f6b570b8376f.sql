ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS payment_failed_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_failed_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_failed_invoice_url text;