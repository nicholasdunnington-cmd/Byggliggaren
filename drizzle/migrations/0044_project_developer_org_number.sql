ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS byggherre_org_nr text NOT NULL DEFAULT '';
COMMENT ON COLUMN public.projects.byggherre_org_nr IS 'Developer identity number, separate from org_nr (main contractor). Never infer from existing contractor data.';
COMMENT ON COLUMN public.projects.org_nr IS 'Operating company/main contractor identity number; not the developer identity number.';