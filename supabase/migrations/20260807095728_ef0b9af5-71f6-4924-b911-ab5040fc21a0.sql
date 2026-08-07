ALTER TABLE public.page_views ADD COLUMN IF NOT EXISTS platform text;
ALTER TABLE public.page_events ADD COLUMN IF NOT EXISTS platform text;