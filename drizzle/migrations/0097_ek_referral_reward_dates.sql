ALTER TABLE public.ek_referral_codes ADD COLUMN reward_lock uuid, ADD COLUMN reward_locked_at timestamptz;
ALTER TABLE public.ek_referrals ADD COLUMN reward_until timestamptz;
CREATE OR REPLACE FUNCTION public.ek_lock_referral_rewards(uid uuid, lease uuid) RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 WITH acquired AS (UPDATE public.ek_referral_codes SET reward_lock=lease,reward_locked_at=now() WHERE user_id=uid AND (reward_lock IS NULL OR reward_locked_at < now()-interval '15 minutes') RETURNING user_id) SELECT EXISTS(SELECT 1 FROM acquired);
$$;
REVOKE ALL ON FUNCTION public.ek_lock_referral_rewards(uuid,uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ek_lock_referral_rewards(uuid,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.ek_extend_referral_trial(ref_id uuid, uid uuid, lease uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.ek_accounts; r public.ek_referrals; until_date timestamptz;
BEGIN
 PERFORM 1 FROM public.ek_referral_codes WHERE user_id=uid AND reward_lock=lease FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 SELECT * INTO a FROM public.ek_accounts WHERE user_id=uid FOR UPDATE;
 SELECT * INTO r FROM public.ek_referrals WHERE id=ref_id AND sender_user_id=uid AND paid_at IS NOT NULL AND reward_applied_at IS NULL FOR UPDATE;
 IF NOT FOUND OR a.trial_ends_at='infinity'::timestamptz OR a.subscription_status IN('active','trialing','past_due') THEN RETURN false; END IF;
 until_date := greatest(a.trial_ends_at,now()) + interval '1 month';
 UPDATE public.ek_accounts SET trial_ends_at=until_date WHERE user_id=uid;
 UPDATE public.ek_referrals SET reward_until=until_date,reward_applied_at=now() WHERE id=ref_id;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.ek_extend_referral_trial(uuid,uuid,uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ek_extend_referral_trial(uuid,uuid,uuid) TO service_role;