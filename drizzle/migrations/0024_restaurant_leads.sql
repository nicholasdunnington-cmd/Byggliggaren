CREATE TABLE public.lead_search_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  apify_run_id text NOT NULL UNIQUE,
  dataset_id text,
  status text NOT NULL DEFAULT 'RUNNING',
  search_terms text[] NOT NULL DEFAULT '{}',
  location text NOT NULL,
  max_per_search integer NOT NULL,
  max_reviews integer NOT NULL,
  with_email boolean NOT NULL DEFAULT true,
  found_count integer,
  imported_count integer,
  new_count integer,
  cost_usd numeric(10,4),
  error text,
  started_by uuid NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.lead_search_runs TO authenticated;
GRANT ALL ON public.lead_search_runs TO service_role;
ALTER TABLE public.lead_search_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read lead runs" ON public.lead_search_runs FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins create lead runs" ON public.lead_search_runs FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin') AND started_by = auth.uid());
CREATE POLICY "Admins update lead runs" ON public.lead_search_runs FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.restaurant_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id text NOT NULL UNIQUE,
  name text NOT NULL,
  category text,
  address text,
  city text,
  phone text,
  website text,
  email text,
  emails text[] NOT NULL DEFAULT '{}',
  reviews_count integer,
  rating numeric(3,2),
  maps_url text,
  search_term text,
  status text NOT NULL DEFAULT 'ny' CHECK (status IN ('ny','kontaktad','registrerad','ej_intressant','avregistrerad')),
  contacted_at timestamptz,
  last_run_id uuid REFERENCES public.lead_search_runs(id) ON DELETE SET NULL,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX restaurant_leads_first_seen_idx ON public.restaurant_leads(first_seen_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.restaurant_leads TO authenticated;
GRANT ALL ON public.restaurant_leads TO service_role;
ALTER TABLE public.restaurant_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read leads" ON public.restaurant_leads FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins insert leads" ON public.restaurant_leads FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update leads" ON public.restaurant_leads FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));