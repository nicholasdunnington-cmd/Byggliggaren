ALTER TABLE public.ek_jobs ADD COLUMN terms_version text NOT NULL DEFAULT '' CHECK (terms_version IN ('','hf17'));
DO $$ DECLARE def text; BEGIN
SELECT pg_get_functiondef('public.ek_public_view(text)'::regprocedure) INTO def;
def := replace(def,'''firm_logo_data'',j.firm_logo_data','''firm_logo_data'',j.firm_logo_data,''terms_version'',j.terms_version'); EXECUTE def;
SELECT pg_get_functiondef('public.ek_public_approve(text)'::regprocedure) INTO def;
def := replace(def,'''firm_logo_data'',j.firm_logo_data','''firm_logo_data'',j.firm_logo_data,''terms_version'',j.terms_version'); EXECUTE def;
END $$;