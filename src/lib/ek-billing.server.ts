import type Stripe from "stripe";
import type { StripeEnv } from "./stripe.server";
import { ekSubscriptionFields } from "./ek-billing";

/** Writes a Stripe subscription onto the person's Entreprenadkoll account. Only the server may change these fields. */
export async function applyEkSubscription(subscription: Stripe.Subscription | Record<string, any>, env: StripeEnv): Promise<void> {
  const userId = (subscription as { metadata?: Record<string, string> }).metadata?.["userId"];
  if (!userId || !/^[0-9a-f-]{36}$/i.test(userId)) { console.error("Entreprenadkoll subscription without userId", (subscription as { id?: string }).id); return; }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const fields = ekSubscriptionFields(subscription as Parameters<typeof ekSubscriptionFields>[0]);
  const { data: current } = await supabaseAdmin.from("ek_accounts").select("stripe_subscription_id, subscription_status").eq("user_id", userId).maybeSingle();
  // An old, ended subscription must not overwrite a newer one that is running.
  if (current?.stripe_subscription_id && current.stripe_subscription_id !== fields.stripe_subscription_id
    && ["active", "trialing", "past_due"].includes(current.subscription_status) && !["active", "trialing", "past_due"].includes(fields.subscription_status)) return;
  const { error } = await supabaseAdmin.from("ek_accounts").upsert({ user_id: userId, ...fields, stripe_env: env, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw new Error(`Entreprenadkoll account update failed: ${error.message}`);
}
