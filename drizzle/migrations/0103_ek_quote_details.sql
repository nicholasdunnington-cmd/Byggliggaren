ALTER TABLE public.ek_accounts
  ADD COLUMN firm_phone text NOT NULL DEFAULT '' CHECK (char_length(firm_phone) <= 30),
  ADD COLUMN firm_email text NOT NULL DEFAULT '' CHECK (char_length(firm_email) <= 254),
  ADD COLUMN firm_address text NOT NULL DEFAULT '' CHECK (char_length(firm_address) <= 200),
  ADD COLUMN firm_contact text NOT NULL DEFAULT '' CHECK (char_length(firm_contact) <= 120),
  ADD COLUMN saved_warranty text NOT NULL DEFAULT '' CHECK (char_length(saved_warranty) <= 300),
  ADD COLUMN saved_insurance text NOT NULL DEFAULT '' CHECK (char_length(saved_insurance) <= 300);
GRANT UPDATE (firm_phone, firm_email, firm_address, firm_contact, saved_warranty, saved_insurance) ON public.ek_accounts TO authenticated;

ALTER TABLE public.ek_jobs
  ADD COLUMN firm_phone text NOT NULL DEFAULT '' CHECK (char_length(firm_phone) <= 30),
  ADD COLUMN firm_email text NOT NULL DEFAULT '' CHECK (char_length(firm_email) <= 254),
  ADD COLUMN firm_address text NOT NULL DEFAULT '' CHECK (char_length(firm_address) <= 200),
  ADD COLUMN firm_contact text NOT NULL DEFAULT '' CHECK (char_length(firm_contact) <= 120),
  ADD COLUMN warranty text NOT NULL DEFAULT '' CHECK (char_length(warranty) <= 300),
  ADD COLUMN insurance text NOT NULL DEFAULT '' CHECK (char_length(insurance) <= 300),
  ADD COLUMN terms_rev smallint NOT NULL DEFAULT 1 CHECK (terms_rev IN (1, 2)),
  ADD COLUMN quote_no integer;
COMMENT ON COLUMN public.ek_jobs.terms_rev IS 'Which standard wording the quote carries: 1 = before validity, delay and final-walkthrough texts, 2 = with them. Stays 1 by default so quotes made by older app versions never gain terms afterwards.';
COMMENT ON COLUMN public.ek_jobs.quote_no IS 'Running quote number per owner, set by trigger on insert and never changed.';

ALTER TABLE public.ek_jobs DISABLE TRIGGER ek_jobs_guard;
UPDATE public.ek_jobs j SET quote_no = n.rn
  FROM (SELECT id, row_number() OVER (PARTITION BY owner_id ORDER BY created_at, id) AS rn FROM public.ek_jobs) n
  WHERE n.id = j.id;
ALTER TABLE public.ek_jobs ENABLE TRIGGER ek_jobs_guard;

CREATE FUNCTION public.ek_quote_no() RETURNS trigger LANGUAGE plpgsql SET search_path TO public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.quote_no := OLD.quote_no; RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.owner_id::text, 4217));
  NEW.quote_no := coalesce((SELECT max(quote_no) FROM public.ek_jobs WHERE owner_id = NEW.owner_id), 0) + 1;
  RETURN NEW;
END $$;
CREATE TRIGGER ek_jobs_quote_no BEFORE INSERT OR UPDATE ON public.ek_jobs FOR EACH ROW EXECUTE FUNCTION public.ek_quote_no();

DO $$ DECLARE source text; revised text;
  extra text := '''firm_logo_data'',j.firm_logo_data,''firm_phone'',j.firm_phone,''firm_email'',j.firm_email,''firm_address'',j.firm_address,''firm_contact'',j.firm_contact,''warranty'',j.warranty,''insurance'',j.insurance,''terms_rev'',j.terms_rev,''quote_no'',j.quote_no';
BEGIN
  source := pg_get_functiondef('public.ek_public_view(text)'::regprocedure);
  revised := replace(source, '''firm_logo_data'',j.firm_logo_data', extra);
  IF revised = source THEN RAISE EXCEPTION 'Expected firm fields missing in ek_public_view'; END IF;
  source := revised;
  revised := replace(replace(source, '''status'',j.status', '''sent_at'',j.sent_at,''status'',j.status'), '''status'',c.status', '''sent_at'',c.sent_at,''status'',c.status');
  IF revised = source THEN RAISE EXCEPTION 'Expected status fields missing in ek_public_view'; END IF;
  EXECUTE revised;
  source := pg_get_functiondef('public.ek_public_approve(text,boolean)'::regprocedure);
  revised := replace(source, '''firm_logo_data'',j.firm_logo_data', extra);
  IF revised = source THEN RAISE EXCEPTION 'Expected firm fields missing in ek_public_approve'; END IF;
  EXECUTE revised;
END $$;