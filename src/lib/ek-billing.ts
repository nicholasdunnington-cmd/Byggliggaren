/** Browser-safe: Entreprenadkoll's personal licence — price, trial and what a person may do. */
export const EK_PRICE_KEY = "entreprenadkoll_person_monthly";
export const EK_MONTHLY_NET_ORE = 32900;
/** 329 kr + 25 % moms. */
export const EK_MONTHLY_GROSS_ORE = 41125;
export const EK_TRIAL_DAYS = 30;
export const EK_PRODUCT_MARK = "entreprenadkoll";
const PAYING = ["active", "trialing", "past_due"];

export type EkAccount = {
  trial_ends_at: string;
  subscription_status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};
export type EkAccess =
  | { state: "demo" }
  | { state: "subscribed"; cancels: boolean; until: string | null; pastDue: boolean }
  | { state: "trial"; daysLeft: number; until: string }
  | { state: "ended" };

/** Same rule as the database: an active subscription, else the trial, else read-only. */
export function ekAccess(account: EkAccount, now: number): EkAccess {
  // Only a server-managed, unbounded account period grants permanent demo access.
  if (account.trial_ends_at === "infinity") return { state: "demo" };
  if (PAYING.includes(account.subscription_status)) {
    return { state: "subscribed", cancels: account.cancel_at_period_end, until: account.current_period_end, pastDue: account.subscription_status === "past_due" };
  }
  const end = Date.parse(account.trial_ends_at);
  if (Number.isFinite(end) && end > now) return { state: "trial", daysLeft: Math.max(1, Math.ceil((end - now) / 86_400_000)), until: account.trial_ends_at };
  return { state: "ended" };
}

export const ekHasSubscription = (status: string) => PAYING.includes(status);

/** Ett Entreprenadkoll-konto räknas som aktivt i superadmin när det är i provperiod eller har ett betalt live-abonnemang. */
export function isActiveEkAccount(account: EkAccount & { stripe_env?: string | null }, now: number): boolean {
  if (account.stripe_env === "sandbox") return false;
  const access = ekAccess(account, now);
  return access.state === "trial" || access.state === "subscribed";
}

/** The rest of the free month carries into the subscription; Stripe needs 48 h lead time, otherwise the first charge is now. */
export function ekCheckoutTrialEnd(nowSeconds: number, trialEndsAt: string | null | undefined): number | undefined {
  const end = Math.floor(Date.parse(trialEndsAt ?? "") / 1000);
  return Number.isFinite(end) && end > nowSeconds + 48 * 60 * 60 ? end : undefined;
}

export function assertEkPrice(price: { active: boolean; currency: string; unit_amount: number | null; recurring: { interval: string; interval_count: number } | null }) {
  if (!price.active || price.currency !== "sek" || price.unit_amount !== EK_MONTHLY_NET_ORE || price.recurring?.interval !== "month" || price.recurring.interval_count !== 1) {
    throw new Error("Entreprenadkolls pris måste vara 329 kr exkl. moms per månad.");
  }
}

/** Checkout and the customer portal may only return to Entreprenadkoll's own pages. */
export function ekReturnUrl(raw: unknown): string {
  if (typeof raw !== "string" || raw.length > 500) throw new Error("Invalid returnUrl");
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error("Invalid returnUrl"); }
  const host = url.hostname.toLowerCase();
  const ok = (url.protocol === "https:" && (host === "entreprenadkoll.se" || host === "www.entreprenadkoll.se" || /^id-preview--[a-z0-9-]+\.lovable\.app$/.test(host)))
    || (url.protocol === "http:" && host === "localhost");
  if (!ok || !url.pathname.startsWith("/jobb")) throw new Error("Invalid returnUrl");
  return url.toString();
}

/** What a Stripe subscription means for the account row. */
export function ekSubscriptionFields(subscription: { id: string; status: string; customer?: unknown; cancel_at_period_end?: boolean | null; current_period_end?: number | null; items?: { data?: Array<{ current_period_end?: number | null }> } | null }) {
  const periodEnd = subscription.items?.data?.[0]?.current_period_end ?? subscription.current_period_end ?? null;
  const customer = typeof subscription.customer === "string" ? subscription.customer : (subscription.customer as { id?: string } | null)?.id ?? null;
  return {
    subscription_status: subscription.status,
    stripe_subscription_id: subscription.id,
    stripe_customer_id: customer,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: subscription.cancel_at_period_end === true,
  };
}

export function isEkSubscription(object: { metadata?: Record<string, unknown> | null } | null | undefined): boolean {
  return object?.metadata?.["product"] === EK_PRODUCT_MARK;
}

/** An invoice carries the mark of the subscription it bills, not its own. */
export function ekInvoiceSubscription(invoice: { parent?: { subscription_details?: { metadata?: Record<string, unknown> | null; subscription?: unknown } | null } | null; subscription_details?: { metadata?: Record<string, unknown> | null } | null; subscription?: unknown } | null | undefined): string | null {
  const details = invoice?.parent?.subscription_details ?? invoice?.subscription_details;
  if (!isEkSubscription(details)) return null;
  const id = invoice?.parent?.subscription_details?.subscription ?? invoice?.subscription;
  return typeof id === "string" && id.startsWith("sub_") ? id : null;
}

/**
 * The firm's details as they should stand on our own receipts: name, address and company number.
 * Null without a firm name, since a receipt addressed to nobody is worse than one addressed to the e-mail.
 */
export function ekReceiptDetails(firm: { firm_name?: string | null; firm_org_nr?: string | null; firm_address?: string | null }): { name: string; orgNr: string; address: { line1: string; postal_code?: string; city?: string; country: "SE" } | null } | null {
  const name = (firm.firm_name ?? "").trim().slice(0, 120);
  if (!name) return null;
  const raw = (firm.firm_address ?? "").trim();
  const comma = raw.indexOf(",");
  const line1 = (comma < 0 ? raw : raw.slice(0, comma)).trim().slice(0, 200);
  const place = /^(\d{3})\s?(\d{2})\s+(.+)$/.exec(comma < 0 ? "" : raw.slice(comma + 1).trim());
  return {
    name,
    orgNr: (firm.firm_org_nr ?? "").trim().slice(0, 20),
    address: line1 ? { line1, ...(place ? { postal_code: `${place[1]} ${place[2]}`, city: (place[3] ?? "").slice(0, 100) } : {}), country: "SE" } : null,
  };
}

export const EK_RECEIPT_ORG_FIELD = "Org.nr";
/** Another service's name on a shared payment customer is left alone; only a name we wrote ourselves is replaced. */
export const ekMayWriteReceiptName = (customer: { name?: string | null; metadata?: Record<string, string> | null }) => !customer.name?.trim() || customer.metadata?.["ekFirm"] === "1";
