ALTER TABLE public.scb_establishments
  ADD COLUMN IF NOT EXISTS email_source text,
  ADD COLUMN IF NOT EXISTS website text,
  ADD COLUMN IF NOT EXISTS google_checked_at timestamptz,
  ADD COLUMN IF NOT EXISTS contacted_at timestamptz,
  ADD COLUMN IF NOT EXISTS followup_sent_at timestamptz;
ALTER TABLE public.scb_sync_runs
  ADD COLUMN IF NOT EXISTS apify_run_id text,
  ADD COLUMN IF NOT EXISTS apify_status text,
  ADD COLUMN IF NOT EXISTS apify_terms jsonb,
  ADD COLUMN IF NOT EXISTS apify_found integer;