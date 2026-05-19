-- Add city column to projects
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '';

-- Receipts table: one row per paid activation (Stripe invoice)
CREATE TABLE IF NOT EXISTS public.receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id uuid NOT NULL,
  project_name text NOT NULL DEFAULT '',
  amount integer NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'sek',
  stripe_invoice_id text UNIQUE,
  stripe_hosted_invoice_url text,
  stripe_pdf_url text,
  period_start timestamptz,
  period_end timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner read receipts" ON public.receipts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "admins read all receipts" ON public.receipts FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS receipts_user_id_idx ON public.receipts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS receipts_project_id_idx ON public.receipts(project_id);