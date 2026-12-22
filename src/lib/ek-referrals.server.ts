import type { StripeEnv } from "./stripe.server";
import { earnsReferralMonth, postponeReferralPayment, referralMonthEnd } from "./ek-referrals";
import { isEkSubscription } from "./ek-billing";

/** Only called after Stripe signature validation; neither a link nor a checkout grants a month. */
export async function recordEkReferralPayment(invoice: Record<string, any>, env: StripeEnv, previousPaid: number, userId: string) {
  if (!earnsReferralMonth(invoice, env, previousPaid)) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("ek_referrals")
    .update({ paid_at: new Date().toISOString(), paid_invoice_id: invoice["id"] })
    .eq("referred_user_id", userId).is("paid_at", null).select("sender_user_id").maybeSingle();
  if (error) throw new Error(`Could not record Entreprenadkoll referral reward: ${error.message}`);
  // Replayed invoices also retry a reward whose Stripe response was lost.
  const sender = data ?? (await supabaseAdmin.from("ek_referrals").select("sender_user_id").eq("referred_user_id", userId).eq("paid_invoice_id", invoice["id"]).maybeSingle()).data;
  if (sender) await applyEkReferralRewards(sender.sender_user_id);
}

/** Serialized per sender. No balance credit shared with another brand, no price changes. */
export async function applyEkReferralRewards(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const lease = crypto.randomUUID();
  const locked = await supabaseAdmin.rpc("ek_lock_referral_rewards", { uid: userId, lease });
  if (locked.error) throw new Error(locked.error.message);
  if (!locked.data) return;
  try {
    const { data: rewards, error } = await supabaseAdmin.from("ek_referrals").select("id,reward_until")
      .eq("sender_user_id", userId).not("paid_at", "is", null).is("reward_applied_at", null).order("created_at").order("id").limit(20);
    if (error) throw new Error(error.message);
    for (const reward of rewards ?? []) {
      const { data: account, error: accountError } = await supabaseAdmin.from("ek_accounts").select("stripe_subscription_id,stripe_env,subscription_status,trial_ends_at").eq("user_id", userId).single();
      if (accountError) throw new Error(accountError.message);
      if (account.trial_ends_at === "infinity") return;
      if (!account.stripe_subscription_id) {
        const extended = await supabaseAdmin.rpc("ek_extend_referral_trial", { ref_id: reward.id, uid: userId, lease });
        if (extended.error) throw new Error(extended.error.message);
        continue;
      }
      if (!["active", "trialing"].includes(account.subscription_status)) return;
      if (account.stripe_env !== "live") return;
      const { createStripeClient } = await import("./stripe.server");
      const stripe = createStripeClient("live");
      const subscription = await stripe.subscriptions.retrieve(account.stripe_subscription_id);
      if (!isEkSubscription(subscription) || subscription.metadata["userId"] !== userId) throw new Error("Referral subscription does not belong to this Entreprenadkoll account");
      // Never reactivate a cancelled subscription or postpone an overdue debt.
      if (subscription.cancel_at_period_end || !["active", "trialing"].includes(subscription.status)) return;
      const base = Math.max(subscription.trial_end ?? 0, subscription.items.data[0]?.current_period_end ?? 0, Math.floor(Date.now() / 1000));
      const target = reward.reward_until ? Math.floor(Date.parse(reward.reward_until) / 1000) : referralMonthEnd(base);
      if (!reward.reward_until) {
        const prepared = await supabaseAdmin.from("ek_referrals").update({ reward_until: new Date(target * 1000).toISOString() }).eq("id", reward.id);
        if (prepared.error) throw new Error(prepared.error.message);
      }
      await postponeReferralPayment({ rewardId: reward.id, target, appliedRewardId: subscription.metadata["ek_referral_reward"], apply: async (until, id) => {
        await stripe.subscriptions.update(subscription.id, { trial_end: until, proration_behavior: "none", metadata: { ek_referral_reward: id } }, { idempotencyKey: `ek-referral-${id}` });
      } });
      const savedAccount = await supabaseAdmin.from("ek_accounts").update({ subscription_status: "trialing", current_period_end: new Date(target * 1000).toISOString() }).eq("user_id", userId);
      if (savedAccount.error) throw new Error(savedAccount.error.message);
      const marked = await supabaseAdmin.from("ek_referrals").update({ reward_applied_at: new Date().toISOString() }).eq("id", reward.id).is("reward_applied_at", null);
      if (marked.error) throw new Error(marked.error.message);
    }
  } finally {
    const released = await supabaseAdmin.from("ek_referral_codes").update({ reward_lock: null, reward_locked_at: null }).eq("user_id", userId).eq("reward_lock", lease);
    if (released.error) throw new Error(released.error.message);
  }
}