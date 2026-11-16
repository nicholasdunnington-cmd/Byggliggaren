CREATE TABLE public.scb_workshops (
  cfar_nr bigint PRIMARY KEY,
  pe_org_nr text, name text, company_name text, sni text,
  street text, post_nr text, city text, kommun text, lan text, employees_class text,
  ad_blocked boolean NOT NULL DEFAULT false,
  phone_blocked boolean NOT NULL DEFAULT false,
  email_blocked boolean NOT NULL DEFAULT false,
  phone text, email text, start_date date,
  status text NOT NULL DEFAULT 'ny',
  contacted_at timestamptz,
  invite_token text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '') UNIQUE,
  invite_opened_at timestamptz,
  registered_at timestamptz,
  first_seen_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.scb_workshops TO authenticated;
GRANT ALL ON public.scb_workshops TO service_role;
ALTER TABLE public.scb_workshops ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read workshops" ON public.scb_workshops FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update workshops" ON public.scb_workshops FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.workshop_invite_open(_token text)
 RETURNS TABLE(name text, company_name text, street text, post_nr text, city text, pe_org_nr text, email text)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN; END IF;
  UPDATE public.scb_workshops w SET invite_opened_at = now() WHERE w.invite_token = _token AND w.invite_opened_at IS NULL;
  RETURN QUERY SELECT w.name, w.company_name, w.street, w.post_nr, w.city, w.pe_org_nr,
    CASE WHEN w.email_blocked THEN NULL ELSE w.email END
    FROM public.scb_workshops w WHERE w.invite_token = _token;
END; $$;

CREATE OR REPLACE FUNCTION public.workshop_invite_registered(_token text)
 RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN false; END IF;
  UPDATE public.scb_workshops SET status = 'registrerad', registered_at = COALESCE(registered_at, now()) WHERE invite_token = _token;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END; $$;
GRANT EXECUTE ON FUNCTION public.workshop_invite_open(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.workshop_invite_registered(text) TO authenticated;