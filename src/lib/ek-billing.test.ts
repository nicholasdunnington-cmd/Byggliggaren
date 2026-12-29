import { describe, expect, it } from "vitest";
import { EK_MONTHLY_GROSS_ORE, EK_MONTHLY_NET_ORE, assertEkPrice, ekAccess, ekCheckoutTrialEnd, ekReturnUrl, ekInvoiceSubscription, ekSubscriptionFields, isActiveEkAccount, isEkSubscription } from "./ek-billing";

const now = Date.parse("2027-01-10T12:00:00Z");
const base = { trial_ends_at: "2027-01-20T12:00:00Z", subscription_status: "none", current_period_end: null, cancel_at_period_end: false };

describe("Entreprenadkoll licence", () => {
  it("keeps the server-granted test account active permanently without payment", () => {
    const demo = { ...base, trial_ends_at: "infinity" };
    expect(ekAccess(demo, now)).toEqual({ state: "demo" });
    expect(ekAccess(demo, Date.parse("2127-01-20T00:00:00Z"))).toEqual({ state: "demo" });
    expect(ekAccess({ ...base, trial_ends_at: "2026-12-01T00:00:00Z" }, now)).toEqual({ state: "ended" });
  });
  it("costs 329 kr excluding VAT per person and month", () => {
    expect(EK_MONTHLY_NET_ORE).toBe(32900);
    expect(EK_MONTHLY_GROSS_ORE).toBe(Math.round(32900 * 1.25));
    expect(() => assertEkPrice({ active: true, currency: "sek", unit_amount: 32900, recurring: { interval: "month", interval_count: 1 } })).not.toThrow();
    expect(() => assertEkPrice({ active: true, currency: "sek", unit_amount: 28900, recurring: { interval: "month", interval_count: 1 } })).toThrow();
  });
  it("gives a 30-day trial, then read-only until a subscription is active", () => {
    expect(ekAccess(base, now)).toEqual({ state: "trial", daysLeft: 10, until: base.trial_ends_at });
    expect(ekAccess({ ...base, trial_ends_at: "2027-01-10T11:59:00Z" }, now)).toEqual({ state: "ended" });
    expect(ekAccess({ ...base, trial_ends_at: "2026-12-01T00:00:00Z", subscription_status: "active" }, now).state).toBe("subscribed");
    expect(ekAccess({ ...base, trial_ends_at: "2026-12-01T00:00:00Z", subscription_status: "canceled" }, now)).toEqual({ state: "ended" });
  });
  it("keeps the rest of the free month at checkout and never extends it", () => {
    const seconds = Math.floor(now / 1000);
    expect(ekCheckoutTrialEnd(seconds, base.trial_ends_at)).toBe(Math.floor(Date.parse(base.trial_ends_at) / 1000));
    expect(ekCheckoutTrialEnd(seconds, "2027-01-11T12:00:00Z")).toBeUndefined();
    expect(ekCheckoutTrialEnd(seconds, "2026-12-01T00:00:00Z")).toBeUndefined();
  });
  it("only returns to Entreprenadkoll's own pages", () => {
    expect(ekReturnUrl("https://entreprenadkoll.se/jobb/abonnemang?klar=1")).toContain("/jobb/abonnemang");
    expect(() => ekReturnUrl("https://byggliggaren.com/jobb/abonnemang")).toThrow();
    expect(() => ekReturnUrl("https://entreprenadkoll.se.evil.com/jobb")).toThrow();
    expect(() => ekReturnUrl("https://entreprenadkoll.se/admin")).toThrow();
  });
  it("reads status and period from a subscription and recognises its own", () => {
    expect(ekSubscriptionFields({ id: "sub_1", status: "active", customer: "cus_1", cancel_at_period_end: true, items: { data: [{ current_period_end: 1800000000 }] } }))
      .toEqual({ subscription_status: "active", stripe_subscription_id: "sub_1", stripe_customer_id: "cus_1", current_period_end: new Date(1800000000 * 1000).toISOString(), cancel_at_period_end: true });
    expect(isEkSubscription({ metadata: { product: "entreprenadkoll" } })).toBe(true);
    expect(isEkSubscription({ metadata: { projectId: "x" } })).toBe(false);
  });
  it("recognises its own invoices by the subscription they bill, never a project's", () => {
    const mark = { product: "entreprenadkoll", userId: "u" };
    expect(ekInvoiceSubscription({ parent: { subscription_details: { metadata: mark, subscription: "sub_1" } } })).toBe("sub_1");
    expect(ekInvoiceSubscription({ subscription_details: { metadata: mark }, subscription: "sub_2" })).toBe("sub_2");
    expect(ekInvoiceSubscription({ parent: { subscription_details: { metadata: { projectId: "p" }, subscription: "sub_3" } } })).toBeNull();
    expect(ekInvoiceSubscription({ subscription: "sub_4" })).toBeNull();
  });
  it("räknar provmånad och betalande konton som aktiva, men inte avslutade, demo eller test", () => {
    expect(isActiveEkAccount(base, now)).toBe(true);
    expect(isActiveEkAccount({ ...base, trial_ends_at: "2026-12-01T00:00:00Z", subscription_status: "active", stripe_env: "live" }, now)).toBe(true);
    expect(isActiveEkAccount({ ...base, trial_ends_at: "2026-12-01T00:00:00Z", subscription_status: "active", stripe_env: "sandbox" }, now)).toBe(false);
    expect(isActiveEkAccount({ ...base, trial_ends_at: "2026-12-01T00:00:00Z", subscription_status: "canceled" }, now)).toBe(false);
    expect(isActiveEkAccount({ ...base, trial_ends_at: "infinity" }, now)).toBe(false);
  });
});
