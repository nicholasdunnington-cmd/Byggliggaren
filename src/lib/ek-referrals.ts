import { ekInvoiceSubscription } from "./ek-billing";

export const EK_REFERRAL_MESSAGE = "Jag använder Entreprenadkoll för avtal, tillägg och fakturaunderlag. Testa gärna tjänsten du också!";
export function referralLinks(token: string, phone: string, email: string, message: string) {
  const url = `https://entreprenadkoll.se/logga-in?ref=${encodeURIComponent(token)}`;
  const body = `${message.trim() || EK_REFERRAL_MESSAGE}\n\n${url}`;
  return { url, body, sms: `sms:${phone.replace(/[^+\d]/g, "")}?body=${encodeURIComponent(body)}`, email: `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent("Testa Entreprenadkoll")}&body=${encodeURIComponent(body)}` };
}
export function earnsReferralMonth(invoice: Parameters<typeof ekInvoiceSubscription>[0] & { amount_paid?: number; status?: string; livemode?: boolean }, environment: string, previousPaid: number) {
  return environment === "live" && invoice?.livemode === true && invoice.status === "paid" && (invoice.amount_paid ?? 0) > 0 && previousPaid === 0 && Boolean(ekInvoiceSubscription(invoice));
}

/** One calendar month, clamped at month end (31 January → 28/29 February). */
export function referralMonthEnd(baseSeconds: number) {
  const date = new Date(baseSeconds * 1000);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 1);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return Math.floor(date.getTime() / 1000);
}

/** Persisted target makes replay safe even after Stripe's idempotency key has expired. */
export async function postponeReferralPayment(input: { rewardId: string; target: number; appliedRewardId: string | undefined; apply: (target: number, rewardId: string) => Promise<void> }) {
  if (input.appliedRewardId !== input.rewardId) await input.apply(input.target, input.rewardId);
}