DROP FUNCTION IF EXISTS public.ek_admin_overview();
CREATE FUNCTION public.ek_admin_overview() RETURNS TABLE (
  user_id uuid, email text, created_at timestamptz, trial_ends_at timestamptz, subscription_status text,
  current_period_end timestamptz, cancel_at_period_end boolean, stripe_env text,
  jobs bigint, approved_jobs bigint, changes bigint, approved_changes bigint, last_activity timestamptz,
  firm_name text, sent_jobs bigint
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
    greatest(a.updated_at, (SELECT max(j.updated_at) FROM public.ek_jobs j WHERE j.owner_id = a.user_id), (SELECT max(c.updated_at) FROM public.ek_changes c WHERE c.owner_id = a.user_id)),
    a.firm_name::text,
    (SELECT count(*) FROM public.ek_jobs j WHERE j.owner_id = a.user_id AND j.status <> 'utkast')
  FROM public.ek_accounts a LEFT JOIN auth.users u ON u.id = a.user_id
  ORDER BY a.created_at DESC LIMIT 1000;
END $$;
REVOKE EXECUTE ON FUNCTION public.ek_admin_overview() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ek_admin_overview() TO authenticated, service_role;