ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS cancel_reason text,
  ADD COLUMN IF NOT EXISTS cancel_reason_note text,
  ADD COLUMN IF NOT EXISTS cancel_reason_at timestamptz;