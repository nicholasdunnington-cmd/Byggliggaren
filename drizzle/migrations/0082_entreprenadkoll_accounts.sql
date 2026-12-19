CREATE TABLE public.ek_accounts (
  user_id uuid PRIMARY KEY,
  trial_ends_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  subscription_status text NOT NULL DEFAULT 'none',
  stripe_customer_id text,
  stripe_subscription_id text,
  stripe_env text CHECK (stripe_env IS NULL OR stripe_env IN ('sandbox','live')),
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ek_accounts TO authenticated;
GRANT ALL ON public.ek_accounts TO service_role;
ALTER TABLE public.ek_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "User reads own account" ON public.ek_accounts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

-- Skapar kontot första gången och startar provperioden; ändrar aldrig ett befintligt konto.
CREATE OR REPLACE FUNCTION public.ek_ensure_account() RETURNS public.ek_accounts
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _row public.ek_accounts;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Inte inloggad'; END IF;
  INSERT INTO public.ek_accounts (user_id) VALUES (_uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO _row FROM public.ek_accounts WHERE user_id = _uid;
  RETURN _row;
END $$;
REVOKE EXECUTE ON FUNCTION public.ek_ensure_account() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ek_ensure_account() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.ek_has_access(_uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.ek_accounts a WHERE a.user_id = _uid
    AND (a.trial_ends_at > now() OR a.subscription_status IN ('active','trialing','past_due')))
$$;
REVOKE EXECUTE ON FUNCTION public.ek_has_access(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ek_has_access(uuid) TO service_role;

-- Nytt jobb, nytt tillägg och utskick till kund kräver provperiod eller abonnemang.
CREATE OR REPLACE FUNCTION public.ek_require_access() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RETURN NEW; END IF;
  INSERT INTO public.ek_accounts (user_id) VALUES (_uid) ON CONFLICT (user_id) DO NOTHING;
  IF NOT public.ek_has_access(_uid) THEN
    RAISE EXCEPTION 'Provperioden är slut. Starta abonnemanget på entreprenadkoll.se för att fortsätta.';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.ek_require_access() FROM public, anon, authenticated;

CREATE TRIGGER ek_jobs_access_insert BEFORE INSERT ON public.ek_jobs FOR EACH ROW EXECUTE FUNCTION public.ek_require_access();
CREATE TRIGGER ek_changes_access_insert BEFORE INSERT ON public.ek_changes FOR EACH ROW EXECUTE FUNCTION public.ek_require_access();
CREATE TRIGGER ek_jobs_access_send BEFORE UPDATE ON public.ek_jobs FOR EACH ROW WHEN (NEW.status = 'skickat' AND OLD.status = 'utkast') EXECUTE FUNCTION public.ek_require_access();
CREATE TRIGGER ek_changes_access_send BEFORE UPDATE ON public.ek_changes FOR EACH ROW WHEN (NEW.status = 'skickat' AND OLD.status = 'utkast') EXECUTE FUNCTION public.ek_require_access();

-- Befintliga användare får sitt konto med provperiod från i dag.
INSERT INTO public.ek_accounts (user_id) SELECT DISTINCT owner_id FROM public.ek_jobs ON CONFLICT DO NOTHING;

-- Superadmin: översikt utan avtalstexter och personnummer.
CREATE OR REPLACE FUNCTION public.ek_admin_overview() RETURNS TABLE (
  user_id uuid, email text, created_at timestamptz, trial_ends_at timestamptz, subscription_status text,
  current_period_end timestamptz, cancel_at_period_end boolean, stripe_env text,
  jobs bigint, approved_jobs bigint, changes bigint, approved_changes bigint, last_activity timestamptz
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Endast superadmin'; END IF;
  RETURN QUERY
  SELECT a.user_id, u.email::text, a.created_at, a.trial_ends_at, a.subscription_status,
    a.current_period_end, a.cancel_at_period_end, a.stripe_env,
    (SELECT count(*) FROM public.ek_jobs j WHERE j.owner_id = a.user_id),
    (SELECT count(*) FROM public.ek_jobs j WHERE j.owner_id = a.user_id AND j.status IN ('godkant','klart')),
    (SELECT count(*) FROM public.ek_changes c WHERE c.owner_id = a.user_id),
    (SELECT count(*) FROM public.ek_changes c WHERE c.owner_id = a.user_id AND c.status = 'godkant'),
    greatest(a.updated_at, (SELECT max(j.updated_at) FROM public.ek_jobs j WHERE j.owner_id = a.user_id), (SELECT max(c.updated_at) FROM public.ek_changes c WHERE c.owner_id = a.user_id))
  FROM public.ek_accounts a LEFT JOIN auth.users u ON u.id = a.user_id
  ORDER BY a.created_at DESC LIMIT 1000;
END $$;
REVOKE EXECUTE ON FUNCTION public.ek_admin_overview() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ek_admin_overview() TO authenticated, service_role;