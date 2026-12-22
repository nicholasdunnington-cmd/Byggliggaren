CREATE TABLE public.ek_referral_codes (
 user_id uuid PRIMARY KEY REFERENCES public.ek_accounts(user_id) ON DELETE CASCADE,
 token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ek_referral_codes TO authenticated;
GRANT ALL ON public.ek_referral_codes TO service_role;
ALTER TABLE public.ek_referral_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_code ON public.ek_referral_codes FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE TABLE public.ek_referrals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 sender_user_id uuid NOT NULL REFERENCES public.ek_accounts(user_id) ON DELETE CASCADE,
 referred_user_id uuid NOT NULL UNIQUE REFERENCES public.ek_accounts(user_id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 paid_at timestamptz,
 paid_invoice_id text UNIQUE,
 reward_applied_at timestamptz,
 CONSTRAINT no_self_referral CHECK(sender_user_id <> referred_user_id)
);
CREATE INDEX ek_referrals_sender_created ON public.ek_referrals(sender_user_id,created_at DESC);
GRANT SELECT ON public.ek_referrals TO authenticated;
GRANT ALL ON public.ek_referrals TO service_role;
ALTER TABLE public.ek_referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_referrals ON public.ek_referrals FOR SELECT TO authenticated USING (sender_user_id = (select auth.uid()));
CREATE OR REPLACE FUNCTION public.ek_referral_code() RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); code uuid;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Inte inloggad'; END IF;
 PERFORM public.ek_ensure_account();
 INSERT INTO public.ek_referral_codes(user_id) VALUES(uid) ON CONFLICT(user_id) DO NOTHING;
 SELECT token INTO code FROM public.ek_referral_codes WHERE user_id=uid;
 RETURN code;
END $$;
REVOKE ALL ON FUNCTION public.ek_referral_code() FROM public,anon;
GRANT EXECUTE ON FUNCTION public.ek_referral_code() TO authenticated;
CREATE OR REPLACE FUNCTION public.ek_claim_referral(code uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); sender uuid; own public.ek_accounts;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Inte inloggad'; END IF;
 own:=public.ek_ensure_account();
 IF own.created_at < now()-interval '24 hours' OR own.stripe_subscription_id IS NOT NULL OR own.trial_ends_at='infinity'::timestamptz THEN RETURN false; END IF;
 SELECT c.user_id INTO sender FROM public.ek_referral_codes c JOIN public.ek_accounts a ON a.user_id=c.user_id WHERE c.token=code AND a.trial_ends_at<>'infinity'::timestamptz;
 IF sender IS NULL OR sender=uid THEN RETURN false; END IF;
 INSERT INTO public.ek_referrals(sender_user_id,referred_user_id) VALUES(sender,uid) ON CONFLICT(referred_user_id) DO NOTHING;
 RETURN EXISTS(SELECT 1 FROM public.ek_referrals WHERE referred_user_id=uid AND sender_user_id=sender);
END $$;
REVOKE ALL ON FUNCTION public.ek_claim_referral(uuid) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.ek_claim_referral(uuid) TO authenticated;
COMMENT ON TABLE public.ek_referrals IS 'One earned month per new Entreprenadkoll customer, after first positive live payment. Applying the reward is server-managed.';