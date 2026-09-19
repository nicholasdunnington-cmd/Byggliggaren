ALTER TABLE public.page_views ADD COLUMN IF NOT EXISTS asn integer, ADD COLUMN IF NOT EXISTS as_org text;
CREATE INDEX IF NOT EXISTS page_views_as_org_idx ON public.page_views (as_org, ts DESC);