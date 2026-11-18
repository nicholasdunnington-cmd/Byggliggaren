CREATE TABLE public.building_permit_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid,
  lan text NOT NULL,
  kommuner text[] NOT NULL,
  uncovered text[] NOT NULL DEFAULT '{}',
  days integer NOT NULL DEFAULT 14,
  budget_usd numeric(6,2) NOT NULL,
  spent_usd numeric(8,4) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'collecting',
  apify_run_id text,
  apify_terms jsonb,
  found_count integer NOT NULL DEFAULT 0,
  qualified_count integer NOT NULL DEFAULT 0,
  note text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
GRANT SELECT ON public.building_permit_runs TO authenticated;
GRANT ALL ON public.building_permit_runs TO service_role;
ALTER TABLE public.building_permit_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read permit runs" ON public.building_permit_runs FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.building_permits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_key text NOT NULL UNIQUE,
  source text NOT NULL,
  run_id uuid REFERENCES public.building_permit_runs(id) ON DELETE SET NULL,
  kommun_code text NOT NULL,
  kommun text NOT NULL,
  lan text NOT NULL,
  fastighet text NOT NULL,
  title text NOT NULL,
  category text NOT NULL,
  case_nr text,
  decision_date date,
  published_date date,
  source_url text,
  stage text NOT NULL DEFAULT 'agare',
  reject_reason text,
  owner_name text,
  org_nr text,
  owner_evidence text,
  website text,
  email text,
  phone text,
  contact_source text,
  employees_class integer,
  status text NOT NULL DEFAULT 'ny',
  contacted_at timestamptz,
  follow_up_at date,
  followed_up_at timestamptz,
  invite_token text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '') UNIQUE,
  invite_opened_at timestamptz,
  registered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX building_permits_run_stage_idx ON public.building_permits (run_id, stage);
CREATE INDEX building_permits_stage_lan_idx ON public.building_permits (stage, lan);
GRANT SELECT, UPDATE ON public.building_permits TO authenticated;
GRANT ALL ON public.building_permits TO service_role;
ALTER TABLE public.building_permits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read permits" ON public.building_permits FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update permits" ON public.building_permits FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.permit_invite_open(_token text)
 RETURNS TABLE(fastighet text, kommun text, owner_name text, org_nr text, email text)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN; END IF;
  UPDATE public.building_permits p SET invite_opened_at = now()
    WHERE p.invite_token = _token AND p.stage = 'klar' AND p.invite_opened_at IS NULL;
  RETURN QUERY SELECT p.fastighet, p.kommun, p.owner_name, p.org_nr, p.email
    FROM public.building_permits p WHERE p.invite_token = _token AND p.stage = 'klar';
END; $$;

CREATE OR REPLACE FUNCTION public.permit_invite_registered(_token text)
 RETURNS boolean
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN false; END IF;
  UPDATE public.building_permits SET status = 'registrerad', registered_at = COALESCE(registered_at, now())
    WHERE invite_token = _token AND stage = 'klar';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END; $$;
REVOKE ALL ON FUNCTION public.permit_invite_open(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.permit_invite_registered(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.permit_invite_open(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.permit_invite_registered(text) TO authenticated;