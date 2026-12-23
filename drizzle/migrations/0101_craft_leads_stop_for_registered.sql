-- Den som skapat konto i Entreprenadkoll ska inte få fler säljmejl: leadet blir "registrerad" och planerade mejl avbryts.
CREATE FUNCTION public.craft_org_digits(_org text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path TO 'public', 'pg_temp'
AS $$ SELECT CASE WHEN length(regexp_replace(coalesce(_org, ''), '\D', '', 'g')) >= 10
  THEN right(regexp_replace(_org, '\D', '', 'g'), 10) ELSE NULL END $$;
REVOKE ALL ON FUNCTION public.craft_org_digits(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.craft_org_digits(text) TO service_role;

CREATE FUNCTION public.craft_leads_stop_for_account() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _email text;
  _org text := public.craft_org_digits(NEW.firm_org_nr);
  _ids text[];
BEGIN
  SELECT lower(btrim(u.email)) INTO _email FROM auth.users u WHERE u.id = NEW.user_id;
  WITH hit AS (
    UPDATE public.craft_leads l SET status = 'registrerad'
    WHERE l.status IN ('ny', 'kontaktad', 'intresserad')
      AND ((coalesce(_email, '') <> '' AND lower(btrim(l.email)) = _email)
        OR (_org IS NOT NULL AND public.craft_org_digits(l.org_nr) = _org))
    RETURNING l.id::text AS id
  ) SELECT array_agg(id) INTO _ids FROM hit;
  IF _ids IS NOT NULL THEN
    UPDATE public.outreach_queue q SET status = 'avbruten', error = 'Har skapat konto i Entreprenadkoll'
    WHERE q.source = 'hantverkare' AND q.status = 'planerad' AND q.lead_id = ANY(_ids);
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- Kontot ska alltid kunna skapas, även om säljlistan inte gick att uppdatera.
  RAISE WARNING 'craft_leads_stop_for_account: %', SQLERRM;
  RETURN NULL;
END; $function$;
REVOKE ALL ON FUNCTION public.craft_leads_stop_for_account() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER ek_accounts_stop_craft_outreach AFTER INSERT OR UPDATE OF firm_org_nr ON public.ek_accounts
  FOR EACH ROW EXECUTE FUNCTION public.craft_leads_stop_for_account();

-- Ett bolag som läggs in, eller får sin e-postadress, efter att kontot redan finns märks på samma sätt.
CREATE FUNCTION public.craft_lead_registered_check() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _email text := lower(btrim(coalesce(NEW.email, '')));
  _org text := public.craft_org_digits(NEW.org_nr);
BEGIN
  IF NEW.status NOT IN ('ny', 'kontaktad', 'intresserad') THEN RETURN NEW; END IF;
  IF EXISTS (
    SELECT 1 FROM public.ek_accounts a LEFT JOIN auth.users u ON u.id = a.user_id
    WHERE (_email <> '' AND lower(btrim(u.email)) = _email)
       OR (_org IS NOT NULL AND public.craft_org_digits(a.firm_org_nr) = _org)
  ) THEN
    NEW.status := 'registrerad';
    UPDATE public.outreach_queue q SET status = 'avbruten', error = 'Har skapat konto i Entreprenadkoll'
    WHERE q.source = 'hantverkare' AND q.status = 'planerad' AND q.lead_id = NEW.id::text;
  END IF;
  RETURN NEW;
END; $function$;
REVOKE ALL ON FUNCTION public.craft_lead_registered_check() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER craft_leads_registered_check BEFORE INSERT OR UPDATE OF email, org_nr ON public.craft_leads
  FOR EACH ROW EXECUTE FUNCTION public.craft_lead_registered_check();