import type Stripe from "stripe";
import type { StripeEnv } from "./stripe.server";
import { EK_RECEIPT_ORG_FIELD, ekInvoiceSubscription, ekMayWriteReceiptName, ekReceiptDetails, ekSubscriptionFields } from "./ek-billing";
import { ekStartedKey, paidActivationKey, shouldNotifyFirstPayment } from "./admin-notification-rules";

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
  const { applyEkReferralRewards } = await import("./ek-referrals.server");
  await applyEkReferralRewards(userId);
}

async function ekPerson(userId: string | undefined): Promise<{ userEmail: string | null; userName: string | null }> {
  if (!userId || !/^[0-9a-f-]{36}$/i.test(userId)) return { userEmail: null, userName: null };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("profiles").select("email, full_name").eq("id", userId).maybeSingle();
  const profile = data as { email?: string | null; full_name?: string | null } | null;
  return { userEmail: profile?.email ?? null, userName: profile?.full_name ?? null };
}

const kronor = (ore: number, currency: string) => new Intl.NumberFormat("sv-SE", { style: "currency", currency }).format(ore / 100);

/** A new subscription whose first charge waits for the free month to end: told to Nicholas as started, never as paid. */
export async function notifyEkSubscriptionStarted(subscription: Record<string, any>, env: StripeEnv): Promise<void> {
  if (subscription["status"] !== "trialing" || typeof subscription["id"] !== "string") return;
  const firstCharge = typeof subscription["trial_end"] === "number"
    ? new Date(subscription["trial_end"] * 1000).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Stockholm" })
    : null;
  const { sendAdminNotification } = await import("./admin-notify.server");
  await sendAdminNotification({
    event: "subscription_started",
    siteBrand: "entreprenadkoll",
    ...(await ekPerson(subscription["metadata"]?.["userId"])),
    amountLabel: firstCharge ? `0 kr nu, första betalning ${firstCharge}` : "0 kr nu",
    idempotencyKey: ekStartedKey(env, subscription["id"]),
  });
}

/** The first invoice of a subscription that was actually paid; renewals stay quiet. */
export async function notifyEkFirstPayment(invoice: Record<string, any>, env: StripeEnv): Promise<void> {
  const subscriptionId = ekInvoiceSubscription(invoice);
  const paid = Number(invoice["amount_paid"] ?? 0);
  if (!subscriptionId || paid <= 0) return;
  const { createStripeClient } = await import("./stripe.server");
  const earlier = await createStripeClient(env).invoices.list({ subscription: subscriptionId, status: "paid", limit: 100 });
  const previousPaid = earlier.data.filter((i) => i.id !== invoice["id"] && i.amount_paid > 0).length;
  if (!shouldNotifyFirstPayment(paid, previousPaid)) return;
  // Resolve ownership from the subscription, never a visitor-supplied user id.
  const subscription = await createStripeClient(env).subscriptions.retrieve(subscriptionId);
  const referredUserId = subscription.metadata["userId"];
  if (referredUserId) {
    const { recordEkReferralPayment } = await import("./ek-referrals.server");
    await recordEkReferralPayment(invoice, env, previousPaid, referredUserId);
  }
  const person = await ekPerson(invoice["parent"]?.["subscription_details"]?.["metadata"]?.["userId"] ?? invoice["subscription_details"]?.["metadata"]?.["userId"]);
  const { sendAdminNotification } = await import("./admin-notify.server");
  await sendAdminNotification({
    event: "subscription_paid",
    siteBrand: "entreprenadkoll",
    userEmail: person.userEmail ?? invoice["customer_email"] ?? null,
    userName: person.userName,
    amountLabel: `${kronor(paid, invoice["currency"] ?? "sek")} inkl. moms`,
    idempotencyKey: paidActivationKey(env, subscriptionId),
  });
}

/** Puts the firm's name, address and company number on the payment customer, so that our receipts carry them. */
export async function applyEkFirmToCustomer(stripe: Stripe, customerId: string, firm: Parameters<typeof ekReceiptDetails>[0]): Promise<boolean> {
  const details = ekReceiptDetails(firm);
  if (!details) return false;
  const customer = await stripe.customers.retrieve(customerId);
  if (customer.deleted || !ekMayWriteReceiptName(customer)) return false;
  const others = (customer.invoice_settings?.custom_fields ?? []).filter((field) => field.name !== EK_RECEIPT_ORG_FIELD).slice(0, 3);
  const fields = details.orgNr ? [...others, { name: EK_RECEIPT_ORG_FIELD, value: details.orgNr }] : others;
  await stripe.customers.update(customerId, {
    name: details.name,
    ...(details.address ? { address: details.address } : {}),
    invoice_settings: { custom_fields: fields.length ? fields : "" },
    metadata: { ...customer.metadata, ekFirm: "1" },
  });
  return true;
}
