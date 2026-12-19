CREATE TABLE public.ek_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  firm_name text NOT NULL DEFAULT '',
  customer_name text NOT NULL,
  customer_phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  description text NOT NULL,
  price_model text NOT NULL DEFAULT 'fast' CHECK (price_model IN ('fast','lopande')),
  fixed_price integer CHECK (fixed_price IS NULL OR fixed_price BETWEEN 0 AND 100000000),
  hourly_rate integer CHECK (hourly_rate IS NULL OR hourly_rate BETWEEN 0 AND 100000),
  status text NOT NULL DEFAULT 'utkast' CHECK (status IN ('utkast','skickat','godkant','klart')),
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  sent_at timestamptz,
  approved_at timestamptz,
  approved_snapshot jsonb,
  total_hours numeric(8,2) CHECK (total_hours IS NULL OR total_hours BETWEEN 0 AND 100000),
  material_total integer CHECK (material_total IS NULL OR material_total BETWEEN 0 AND 100000000),
  receipt_paths text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (char_length(firm_name) <= 120 AND char_length(customer_name) BETWEEN 1 AND 120 AND char_length(customer_phone) <= 30 AND char_length(address) <= 200 AND char_length(description) BETWEEN 1 AND 4000),
  CHECK (cardinality(receipt_paths) <= 12)
);
CREATE INDEX ek_jobs_owner_idx ON public.ek_jobs (owner_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ek_jobs TO authenticated;
GRANT ALL ON public.ek_jobs TO service_role;
ALTER TABLE public.ek_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads own jobs" ON public.ek_jobs FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "Owner creates own jobs" ON public.ek_jobs FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Owner updates own jobs" ON public.ek_jobs FOR UPDATE TO authenticated USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Owner deletes own jobs" ON public.ek_jobs FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));

CREATE TABLE public.ek_changes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.ek_jobs(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 4000),
  price_model text NOT NULL DEFAULT 'fast' CHECK (price_model IN ('fast','lopande')),
  fixed_price integer CHECK (fixed_price IS NULL OR fixed_price BETWEEN 0 AND 100000000),
  hourly_rate integer CHECK (hourly_rate IS NULL OR hourly_rate BETWEEN 0 AND 100000),
  status text NOT NULL DEFAULT 'utkast' CHECK (status IN ('utkast','skickat','godkant')),
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  sent_at timestamptz,
  approved_at timestamptz,
  approved_snapshot jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ek_changes_job_idx ON public.ek_changes (job_id, created_at);
CREATE INDEX ek_changes_owner_idx ON public.ek_changes (owner_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ek_changes TO authenticated;
GRANT ALL ON public.ek_changes TO service_role;
ALTER TABLE public.ek_changes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads own changes" ON public.ek_changes FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "Owner creates changes on own jobs" ON public.ek_changes FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()) AND job_id IN (SELECT id FROM public.ek_jobs WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owner updates own changes" ON public.ek_changes FOR UPDATE TO authenticated USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Owner deletes own changes" ON public.ek_changes FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));

CREATE TABLE public.ek_rot (
  job_id uuid PRIMARY KEY REFERENCES public.ek_jobs(id) ON DELETE CASCADE,
  housing_type text NOT NULL CHECK (housing_type IN ('villa','brf')),
  property_designation text NOT NULL DEFAULT '' CHECK (char_length(property_designation) <= 120),
  brf_org_nr text NOT NULL DEFAULT '' CHECK (char_length(brf_org_nr) <= 20),
  apartment_no text NOT NULL DEFAULT '' CHECK (char_length(apartment_no) <= 20),
  person1_pnr text NOT NULL CHECK (person1_pnr ~ '^[0-9]{8}-[0-9]{4}$'),
  person2_pnr text CHECK (person2_pnr IS NULL OR person2_pnr ~ '^[0-9]{8}-[0-9]{4}$'),
  share1 integer NOT NULL DEFAULT 100 CHECK (share1 BETWEEN 1 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ek_rot TO authenticated;
GRANT ALL ON public.ek_rot TO service_role;
ALTER TABLE public.ek_rot ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads ROT for own jobs" ON public.ek_rot FOR SELECT TO authenticated USING (job_id IN (SELECT id FROM public.ek_jobs WHERE owner_id = (select auth.uid())));

-- Klartecken sätts bara via kundens länk; godkänt innehåll går inte att ändra.
CREATE OR REPLACE FUNCTION public.ek_guard() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE approving boolean := coalesce(current_setting('ek.approving', true), '') = '1';
BEGIN
  NEW.updated_at := now();
  NEW.owner_id := OLD.owner_id;
  NEW.token := OLD.token;
  NEW.created_at := OLD.created_at;
  IF NOT approving THEN
    NEW.approved_at := OLD.approved_at;
    NEW.approved_snapshot := OLD.approved_snapshot;
    IF NEW.status = 'godkant' AND OLD.status NOT IN ('godkant','klart') THEN
      RAISE EXCEPTION 'Klartecken kan bara lämnas av kunden via länken';
    END IF;
    IF OLD.status IN ('godkant','klart') AND NEW.status IN ('utkast','skickat') THEN
      RAISE EXCEPTION 'Ett godkänt avtal kan inte öppnas igen. Lägg till ett tillägg i stället.';
    END IF;
  END IF;
  IF (OLD.status IN ('godkant','klart') OR (OLD.status = 'skickat' AND NEW.status <> 'utkast'))
     AND (to_jsonb(NEW) - ARRAY['status','sent_at','approved_at','approved_snapshot','updated_at','total_hours','material_total','receipt_paths'])
         IS DISTINCT FROM
         (to_jsonb(OLD) - ARRAY['status','sent_at','approved_at','approved_snapshot','updated_at','total_hours','material_total','receipt_paths']) THEN
    RAISE EXCEPTION 'Det som skickats till kunden kan inte ändras. Öppna utkastet igen eller lägg till ett tillägg.';
  END IF;
  IF NEW.status = 'skickat' AND OLD.status = 'utkast' THEN NEW.sent_at := now(); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER ek_jobs_guard BEFORE UPDATE ON public.ek_jobs FOR EACH ROW EXECUTE FUNCTION public.ek_guard();
CREATE TRIGGER ek_changes_guard BEFORE UPDATE ON public.ek_changes FOR EACH ROW EXECUTE FUNCTION public.ek_guard();

-- Nya rader börjar alltid som utkast utan klartecken.
CREATE OR REPLACE FUNCTION public.ek_new_row() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.status := 'utkast'; NEW.sent_at := NULL; NEW.approved_at := NULL; NEW.approved_snapshot := NULL;
  NEW.token := encode(gen_random_bytes(16), 'hex');
  RETURN NEW;
END $$;
CREATE TRIGGER ek_jobs_new BEFORE INSERT ON public.ek_jobs FOR EACH ROW EXECUTE FUNCTION public.ek_new_row();
CREATE TRIGGER ek_changes_new BEFORE INSERT ON public.ek_changes FOR EACH ROW EXECUTE FUNCTION public.ek_new_row();

-- Kundens sida: det som skickats, aldrig personnummer.
CREATE OR REPLACE FUNCTION public.ek_public_view(_token text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('kind','avtal','firm_name',j.firm_name,'customer_name',j.customer_name,'address',j.address,
    'description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,
    'status',j.status,'approved_at',j.approved_at,'job_description',NULL,
    'rot_saved', EXISTS (SELECT 1 FROM ek_rot r WHERE r.job_id = j.id))
  FROM ek_jobs j WHERE j.token = _token AND j.status <> 'utkast' AND char_length(_token) = 32
  UNION ALL
  SELECT jsonb_build_object('kind','tillagg','firm_name',j.firm_name,'customer_name',j.customer_name,'address',j.address,
    'description',c.description,'price_model',c.price_model,'fixed_price',c.fixed_price,'hourly_rate',coalesce(c.hourly_rate, j.hourly_rate),
    'status',c.status,'approved_at',c.approved_at,'job_description',j.description,'rot_saved',false)
  FROM ek_changes c JOIN ek_jobs j ON j.id = c.job_id WHERE c.token = _token AND c.status <> 'utkast' AND char_length(_token) = 32
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.ek_public_approve(_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _token IS NULL OR char_length(_token) <> 32 THEN RETURN NULL; END IF;
  PERFORM set_config('ek.approving', '1', true);
  UPDATE ek_jobs j SET status = 'godkant', approved_at = now(),
    approved_snapshot = jsonb_build_object('description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,'firm_name',j.firm_name,'customer_name',j.customer_name,'address',j.address)
    WHERE j.token = _token AND j.status = 'skickat';
  UPDATE ek_changes c SET status = 'godkant', approved_at = now(),
    approved_snapshot = jsonb_build_object('description',c.description,'price_model',c.price_model,'fixed_price',c.fixed_price,'hourly_rate',c.hourly_rate)
    WHERE c.token = _token AND c.status = 'skickat';
  PERFORM set_config('ek.approving', '', true);
  RETURN ek_public_view(_token);
END $$;

CREATE OR REPLACE FUNCTION public.ek_public_rot(_token text, _housing text, _property text, _brf_org_nr text, _apartment text, _pnr1 text, _pnr2 text, _share1 integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _job uuid;
BEGIN
  IF _token IS NULL OR char_length(_token) <> 32 THEN RETURN false; END IF;
  SELECT id INTO _job FROM ek_jobs WHERE token = _token AND status IN ('skickat','godkant');
  IF _job IS NULL THEN RETURN false; END IF;
  INSERT INTO ek_rot (job_id, housing_type, property_designation, brf_org_nr, apartment_no, person1_pnr, person2_pnr, share1)
  VALUES (_job, _housing, coalesce(_property,''), coalesce(_brf_org_nr,''), coalesce(_apartment,''), _pnr1, nullif(_pnr2,''), CASE WHEN nullif(_pnr2,'') IS NULL THEN 100 ELSE coalesce(_share1, 50) END)
  ON CONFLICT (job_id) DO UPDATE SET housing_type = EXCLUDED.housing_type, property_designation = EXCLUDED.property_designation,
    brf_org_nr = EXCLUDED.brf_org_nr, apartment_no = EXCLUDED.apartment_no, person1_pnr = EXCLUDED.person1_pnr,
    person2_pnr = EXCLUDED.person2_pnr, share1 = EXCLUDED.share1, updated_at = now();
  RETURN true;
END $$;

REVOKE EXECUTE ON FUNCTION public.ek_public_view(text), public.ek_public_approve(text), public.ek_public_rot(text,text,text,text,text,text,text,integer) FROM public;
GRANT EXECUTE ON FUNCTION public.ek_public_view(text), public.ek_public_approve(text), public.ek_public_rot(text,text,text,text,text,text,text,integer) TO anon, authenticated, service_role;

-- Kvittofoton: privata, en mapp per användare.
CREATE POLICY "EK receipts: owner reads" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'ek-receipts' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "EK receipts: owner uploads" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'ek-receipts' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "EK receipts: owner deletes" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'ek-receipts' AND (storage.foldername(name))[1] = (select auth.uid())::text);