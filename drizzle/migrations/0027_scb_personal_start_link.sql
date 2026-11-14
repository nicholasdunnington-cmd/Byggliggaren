ALTER TABLE public.scb_establishments
  ADD COLUMN IF NOT EXISTS invite_token text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', ''),
  ADD COLUMN IF NOT EXISTS invite_opened_at timestamptz,
  ADD COLUMN IF NOT EXISTS registered_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS scb_establishments_invite_token_key ON public.scb_establishments (invite_token);

CREATE OR REPLACE FUNCTION public.scb_invite_open(_token text)
RETURNS TABLE(name text, company_name text, street text, post_nr text, city text, pe_org_nr text, email text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN; END IF;
  UPDATE public.scb_establishments e SET invite_opened_at = now()
    WHERE e.invite_token = _token AND e.invite_opened_at IS NULL;
  RETURN QUERY
    SELECT e.name, e.company_name, e.street, e.post_nr, e.city, e.pe_org_nr,
           CASE WHEN e.email_blocked THEN NULL ELSE e.email END
    FROM public.scb_establishments e WHERE e.invite_token = _token;
END; $$;
REVOKE ALL ON FUNCTION public.scb_invite_open(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.scb_invite_open(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.scb_invite_registered(_token text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN false; END IF;
  UPDATE public.scb_establishments e
    SET status = 'registrerad', registered_at = COALESCE(e.registered_at, now())
    WHERE e.invite_token = _token;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END; $$;
REVOKE ALL ON FUNCTION public.scb_invite_registered(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.scb_invite_registered(text) TO authenticated;