ALTER TABLE public.scb_workshops ADD COLUMN IF NOT EXISTS followup_sent_at timestamptz;
ALTER TABLE public.pm_leads ADD COLUMN IF NOT EXISTS followup_sent_at timestamptz;
ALTER TABLE public.accounting_leads ADD COLUMN IF NOT EXISTS followup_sent_at timestamptz;
ALTER TABLE public.trade_leads ADD COLUMN IF NOT EXISTS followup_sent_at timestamptz;
ALTER TABLE public.restaurant_leads ADD COLUMN IF NOT EXISTS followup_sent_at timestamptz;