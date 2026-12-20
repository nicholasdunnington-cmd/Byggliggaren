ALTER TABLE public.ek_accounts ADD COLUMN firm_logo_data text NOT NULL DEFAULT '' CHECK (firm_logo_data = '' OR (length(firm_logo_data) <= 140000 AND firm_logo_data ~ '^data:image/png;base64,[A-Za-z0-9+/]+=*$'));
ALTER TABLE public.ek_jobs ADD COLUMN firm_logo_data text NOT NULL DEFAULT '' CHECK (firm_logo_data = '' OR (length(firm_logo_data) <= 140000 AND firm_logo_data ~ '^data:image/png;base64,[A-Za-z0-9+/]+=*$'));
DO $$ DECLARE def text; BEGIN
SELECT pg_get_functiondef('public.ek_public_view(text)'::regprocedure) INTO def;
IF position('''firm_org_nr'',j.firm_org_nr' in def)=0 THEN RAISE EXCEPTION 'Expected public view not found'; END IF;
def := replace(def,'''firm_org_nr'',j.firm_org_nr','''firm_org_nr'',j.firm_org_nr,''firm_logo_data'',j.firm_logo_data');
EXECUTE def;
SELECT pg_get_functiondef('public.ek_public_approve(text)'::regprocedure) INTO def;
IF position('''firm_org_nr'',j.firm_org_nr' in def)=0 THEN RAISE EXCEPTION 'Expected approval snapshot not found'; END IF;
def := replace(def,'''firm_org_nr'',j.firm_org_nr','''firm_org_nr'',j.firm_org_nr,''firm_logo_data'',j.firm_logo_data');
EXECUTE def;
END $$;