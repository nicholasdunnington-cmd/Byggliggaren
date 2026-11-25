import type Stripe from "stripe";

type SubscriptionClient = Pick<Stripe, "subscriptions">;

export function subscriptionPeriodEnd(subscription: {
  current_period_end?: number;
  items?: { data: Array<{ current_period_end?: number }> };
}): string | null {
  const end = subscription.items?.data[0]?.current_period_end ?? subscription.current_period_end;
  return end ? new Date(end * 1000).toISOString() : null;
}

/** Cancel the add-on first: a failure must never report the whole project as canceled. */
export async function scheduleDocumentsCancellation(stripe: SubscriptionClient, subscriptionId: string | null) {
  if (!subscriptionId) return null;
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  if (subscription.status === "canceled" || subscription.status === "incomplete_expired") return null;
  const canceled = subscription.cancel_at_period_end
    ? subscription
    : await stripe.subscriptions.update(subscriptionId, { cancel_at_period_end: true });
  return {
    documents_addon_cancel_at_period_end: true,
    documents_addon_period_end: subscriptionPeriodEnd(canceled),
  };
}

export async function scheduleProjectCancellation(
  stripe: SubscriptionClient,
  project: { stripe_subscription_id: string; documents_addon_subscription_id: string | null },
) {
  const addon = await scheduleDocumentsCancellation(stripe, project.documents_addon_subscription_id);
  const main = await stripe.subscriptions.update(project.stripe_subscription_id, { cancel_at_period_end: true });
  return { cancel_at_period_end: true, current_period_end: subscriptionPeriodEnd(main), ...addon };
}