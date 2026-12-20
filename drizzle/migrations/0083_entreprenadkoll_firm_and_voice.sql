ALTER TABLE public.ek_accounts
  ADD COLUMN firm_name text NOT NULL DEFAULT '' CHECK (char_length(firm_name) <= 120),
  ADD COLUMN firm_org_nr text NOT NULL DEFAULT '' CHECK (firm_org_nr = '' OR firm_org_nr ~ '^\d{2}[2-9]\d{3}-\d{4}$'),
  ADD COLUMN default_hourly_rate integer CHECK (default_hourly_rate IS NULL OR default_hourly_rate BETWEEN 0 AND 100000);
GRANT UPDATE (firm_name, firm_org_nr, default_hourly_rate) ON public.ek_accounts TO authenticated;
CREATE POLICY "User updates own firm details" ON public.ek_accounts FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

-- Endast bolagsnummer: ett personnummer (enskild firma) får aldrig hamna på ett jobb eller en kundlänk.
ALTER TABLE public.ek_jobs
  ADD COLUMN firm_org_nr text NOT NULL DEFAULT '' CHECK (firm_org_nr = '' OR firm_org_nr ~ '^\d{2}[2-9]\d{3}-\d{4}$');

CREATE OR REPLACE FUNCTION public.ek_public_view(_token text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('kind','avtal','firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'customer_name',j.customer_name,'address',j.address,
    'description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,
    'status',j.status,'approved_at',j.approved_at,'job_description',NULL,
    'rot_saved', EXISTS (SELECT 1 FROM ek_rot r WHERE r.job_id = j.id))
  FROM ek_jobs j WHERE j.token = _token AND j.status <> 'utkast' AND char_length(_token) = 32
  UNION ALL
  SELECT jsonb_build_object('kind','tillagg','firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'customer_name',j.customer_name,'address',j.address,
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
    approved_snapshot = jsonb_build_object('description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,'firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'customer_name',j.customer_name,'address',j.address)
    WHERE j.token = _token AND j.status = 'skickat';
  UPDATE ek_changes c SET status = 'godkant', approved_at = now(),
    approved_snapshot = jsonb_build_object('description',c.description,'price_model',c.price_model,'fixed_price',c.fixed_price,'hourly_rate',c.hourly_rate)
    WHERE c.token = _token AND c.status = 'skickat';
  PERFORM set_config('ek.approving', '', true);
  RETURN ek_public_view(_token);
END $$;

-- Röstinläsning: en rad per inläsning, utan ljud eller text, för taket per jobb och per dag.
CREATE TABLE public.ek_voice_uses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  ref uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ek_voice_uses_user_idx ON public.ek_voice_uses (user_id, created_at DESC);
GRANT SELECT, INSERT ON public.ek_voice_uses TO authenticated;
GRANT ALL ON public.ek_voice_uses TO service_role;
ALTER TABLE public.ek_voice_uses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "User reads own voice uses" ON public.ek_voice_uses FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "User logs own voice uses" ON public.ek_voice_uses FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
-- Tidpunkten sätts alltid av databasen, så taket inte kan kringgås med ett eget datum.
CREATE OR REPLACE FUNCTION public.ek_voice_use_new() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.created_at := now(); NEW.user_id := coalesce(auth.uid(), NEW.user_id); RETURN NEW; END $$;
CREATE TRIGGER ek_voice_uses_new BEFORE INSERT ON public.ek_voice_uses FOR EACH ROW EXECUTE FUNCTION public.ek_voice_use_new();