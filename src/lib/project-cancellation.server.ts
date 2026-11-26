import type Stripe from "stripe";
import { BUNDLE_ENDING_STATUS, bundledAddonItem, isBundledSubscription } from "./addon-bundle";

type SubscriptionClient = Pick<Stripe, "subscriptions"> & Partial<Pick<Stripe, "subscriptionItems">>;

export function subscriptionPeriodEnd(subscription: {
  current_period_end?: number;
  items?: { data: Array<{ current_period_end?: number }> };
}): string | null {
  const end = subscription.items?.data[0]?.current_period_end ?? subscription.current_period_end;
  return end ? new Date(end * 1000).toISOString() : null;
}

type AddonUpdate = {
  documents_addon_cancel_at_period_end: boolean;
  documents_addon_period_end: string | null;
  documents_addon_subscription_id?: null;
  documents_addon_status?: string;
};

/** Cancel the add-on first: a failure must never report the whole project as canceled. */
export async function scheduleDocumentsCancellation(stripe: SubscriptionClient, subscriptionId: string | null): Promise<AddonUpdate | null> {
  if (!subscriptionId) return null;
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  if (subscription.status === "canceled" || subscription.status === "incomplete_expired") return null;
  if (isBundledSubscription(subscription)) {
    // Shared subscription: only the add-on row is removed, the project keeps running.
    // Nothing is refunded; access lasts until the period already paid for ends.
    const periodEnd = subscriptionPeriodEnd(subscription);
    if (subscription.cancel_at_period_end) {
      return { documents_addon_cancel_at_period_end: true, documents_addon_period_end: periodEnd };
    }
    const item = bundledAddonItem(subscription);
    if (item?.id) {
      if (!stripe.subscriptionItems) throw new Error("Stripe client cannot remove subscription items");
      await stripe.subscriptionItems.del(item.id, { proration_behavior: "none" });
    }
    return {
      documents_addon_cancel_at_period_end: true,
      documents_addon_period_end: periodEnd,
      documents_addon_subscription_id: null,
      documents_addon_status: BUNDLE_ENDING_STATUS,
    };
  }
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
): Promise<{ cancel_at_period_end: boolean; current_period_end: string | null } & Partial<AddonUpdate>> {
  // Shared subscription: one cancellation ends both, so the add-on row must not be removed first.
  const shared = project.documents_addon_subscription_id === project.stripe_subscription_id;
  const addon = shared ? null : await scheduleDocumentsCancellation(stripe, project.documents_addon_subscription_id);
  const main = await stripe.subscriptions.update(project.stripe_subscription_id, { cancel_at_period_end: true });
  const end = subscriptionPeriodEnd(main);
  return {
    cancel_at_period_end: true,
    current_period_end: end,
    ...(shared ? { documents_addon_cancel_at_period_end: true, documents_addon_period_end: end } : addon ?? {}),
  };
}
