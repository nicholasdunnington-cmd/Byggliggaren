ALTER TABLE public.scb_establishments
  ADD COLUMN IF NOT EXISTS signup_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS signed_in_at timestamptz,
  ADD COLUMN IF NOT EXISTS help_sent_at timestamptz;

CREATE OR REPLACE FUNCTION public.scb_invite_step(_token text, _step text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN; END IF;
  IF _step = 'signup' THEN
    UPDATE public.scb_establishments SET signup_started_at = now()
      WHERE invite_token = _token AND signup_started_at IS NULL;
  ELSIF _step = 'signed_in' AND auth.uid() IS NOT NULL THEN
    UPDATE public.scb_establishments SET signed_in_at = now(), signup_started_at = COALESCE(signup_started_at, now())
      WHERE invite_token = _token AND signed_in_at IS NULL;
  END IF;
END; $$;
REVOKE ALL ON FUNCTION public.scb_invite_step(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.scb_invite_step(text, text) TO anon, authenticated;