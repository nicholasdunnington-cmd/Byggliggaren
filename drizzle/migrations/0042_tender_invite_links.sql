ALTER TABLE public.tender_awards
  ADD COLUMN IF NOT EXISTS invite_token text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', ''),
  ADD COLUMN IF NOT EXISTS invite_opened_at timestamptz,
  ADD COLUMN IF NOT EXISTS registered_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS tender_awards_invite_token_key ON public.tender_awards (invite_token);

CREATE OR REPLACE FUNCTION public.tender_invite_open(_token text)
RETURNS TABLE(title text, city text, buyer text, name text, org_nr text, email text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN; END IF;
  UPDATE public.tender_awards t SET invite_opened_at = now()
    WHERE t.invite_token = _token AND t.invite_opened_at IS NULL;
  RETURN QUERY SELECT t.title, t.city, t.buyer, t.name, public.public_org_nr(t.org_nr),
    CASE WHEN t.email_blocked THEN NULL ELSE t.email END
    FROM public.tender_awards t WHERE t.invite_token = _token;
END; $$;

CREATE OR REPLACE FUNCTION public.tender_invite_registered(_token text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN false; END IF;
  UPDATE public.tender_awards SET status = 'registrerad', registered_at = COALESCE(registered_at, now())
    WHERE invite_token = _token;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END; $$;

REVOKE ALL ON FUNCTION public.tender_invite_open(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.tender_invite_registered(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.tender_invite_open(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tender_invite_registered(text) TO authenticated;