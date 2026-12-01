ALTER TABLE public.scb_establishments ADD COLUMN IF NOT EXISTS dismissed_at timestamptz;
ALTER TABLE public.restaurant_leads ADD COLUMN IF NOT EXISTS dismissed_at timestamptz;
ALTER TABLE public.scb_workshops ADD COLUMN IF NOT EXISTS dismissed_at timestamptz;
ALTER TABLE public.building_permits ADD COLUMN IF NOT EXISTS dismissed_at timestamptz;
ALTER TABLE public.pm_leads ADD COLUMN IF NOT EXISTS dismissed_at timestamptz;
ALTER TABLE public.accounting_leads ADD COLUMN IF NOT EXISTS dismissed_at timestamptz;
ALTER TABLE public.trade_leads ADD COLUMN IF NOT EXISTS dismissed_at timestamptz;
ALTER TABLE public.tender_awards ADD COLUMN IF NOT EXISTS dismissed_at timestamptz;