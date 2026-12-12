export const RESTAURANT_MONTHLY_NET_ORE = 84900;
export const RESTAURANT_MONTHLY_GROSS_ORE = 106125;
export const FREE_MONTH_SECONDS = 30 * 24 * 60 * 60;
export const RESTAURANT_PRICE_KEY = "personalloggen_verksamhet_monthly";

export function assertRestaurantPrice(price: {
  active: boolean;
  currency: string;
  unit_amount: number | null;
  recurring: { interval: string; interval_count: number } | null;
}) {
  if (!price.active || price.currency !== "sek" || price.unit_amount !== RESTAURANT_MONTHLY_NET_ORE ||
      price.recurring?.interval !== "month" || price.recurring.interval_count !== 1) {
    throw new Error("Restaurangbokens Stripe-pris måste vara 849 kr exkl. moms per månad.");
  }
}

export function restaurantTrialEnd(now: number, futureStart: number | null) {
  return Math.max(now, futureStart ?? now) + FREE_MONTH_SECONDS;
}

export function restaurantReceiptState(invoice: { status?: string | null; amount_paid?: number | null } | null) {
  return invoice?.status === "paid" && Number(invoice.amount_paid ?? 0) > 0 ? "paid" : "pending";
}

export function restaurantTrialIsActive(subscription: { status: string; trial_end?: number | null }, now: number) {
  return subscription.status === "trialing" && Number(subscription.trial_end ?? 0) > now;
}
/** Preserve the creation trial at web checkout; never grant another month.
 * Legacy businesses retain their original checkout offer. Stripe needs 48h lead time. */
export function restaurantCheckoutTrialEnd(now: number, storedEnd: string | null | undefined, futureStart: number | null) {
  if (!storedEnd) return restaurantTrialEnd(now, futureStart);
  const end = Math.floor(Date.parse(storedEnd) / 1000);
  return Number.isFinite(end) && end > now + 48 * 60 * 60 ? end : undefined;
}
