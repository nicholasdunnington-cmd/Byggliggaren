import { describe, it, expect } from "vitest";
import type Stripe from "stripe";
import { scheduleDocumentsCancellation, scheduleProjectCancellation, subscriptionPeriodEnd } from "./project-cancellation.server";
import { documentAccess, documentRetentionUntil } from "./document-retention";

function fakeStripe({ failed = false, canceled = false } = {}) {
  const calls: string[] = [];
  const subscriptions = {
    retrieve: async () => ({ status: canceled ? "canceled" : "trialing", cancel_at_period_end: false }),
    update: async (id: string, params: { cancel_at_period_end: boolean }) => {
      if (failed && id === "addon") throw new Error("Stripe unavailable");
      calls.push(`${id}:${params.cancel_at_period_end}`);
      return { items: { data: [{ current_period_end: 1796083200 }] } };
    },
  };
  return { stripe: { subscriptions } as unknown as Pick<Stripe, "subscriptions">, calls };
}

describe("project and documents cancellation", () => {
  it("retains download access for 30 days after cancellation, without extending on retry", () => {
    const start = Date.parse("2026-11-25T00:00:00Z");
    const until = documentRetentionUntil(start);
    expect(until).toBe("2026-12-25T00:00:00.000Z");
    expect(documentRetentionUntil(start + 86400000, until)).toBe(until);
    const project = { active: true, documents_addon_active: false, documents_retention_until: until };
    expect(documentAccess(project, start).readable).toBe(true);
    expect(documentAccess(project, start).locked).toBe(true);
    expect(documentAccess(project, start).daysLeft).toBe(30);
    expect(documentAccess(project, Date.parse(until)).readable).toBe(false);
  });
  it("schedules both subscriptions at period end", async () => {
    const { stripe, calls } = fakeStripe();
    const result = await scheduleProjectCancellation(stripe, { stripe_subscription_id: "main", documents_addon_subscription_id: "addon" });
    expect(calls).toEqual(["addon:true", "main:true"]);
    expect(result.documents_addon_cancel_at_period_end).toBe(true);
  });
  it("allows canceling only the add-on", async () => {
    const { stripe, calls } = fakeStripe();
    await scheduleDocumentsCancellation(stripe, "addon");
    expect(calls).toEqual(["addon:true"]);
  });
  it("keeps cancellation working for projects without an add-on", async () => {
    const { stripe, calls } = fakeStripe();
    await scheduleProjectCancellation(stripe, { stripe_subscription_id: "main", documents_addon_subscription_id: null });
    expect(calls).toEqual(["main:true"]);
  });
  it("does not cancel the main subscription if add-on cancellation fails; retry succeeds", async () => {
    const failed = fakeStripe({ failed: true });
    const project = { stripe_subscription_id: "main", documents_addon_subscription_id: "addon" };
    await expect(scheduleProjectCancellation(failed.stripe, project)).rejects.toThrow("Stripe unavailable");
    expect(failed.calls).toEqual([]);
    const retry = fakeStripe();
    await scheduleProjectCancellation(retry.stripe, project);
    expect(retry.calls).toEqual(["addon:true", "main:true"]);
  });
  it("does not try to update an already terminated add-on", async () => {
    const { stripe, calls } = fakeStripe({ canceled: true });
    await scheduleProjectCancellation(stripe, { stripe_subscription_id: "main", documents_addon_subscription_id: "addon" });
    expect(calls).toEqual(["main:true"]);
  });
  it("reads the current Stripe item period with legacy fallback", () => {
    expect(subscriptionPeriodEnd({ items: { data: [{ current_period_end: 1796083200 }] } })).toBe("2026-12-01T00:00:00.000Z");
    expect(subscriptionPeriodEnd({ current_period_end: 1796083200 })).toBe("2026-12-01T00:00:00.000Z");
  });
});
describe("tillägg köpt i samma betalning", () => {
  const shared = { status: "active", cancel_at_period_end: false, metadata: { bundledAddon: "documents", bundledAddonPrice: "price_addon" }, items: { data: [{ id: "si_main", price: { id: "price_main" }, current_period_end: 1796083200 }, { id: "si_addon", price: { id: "price_addon" }, current_period_end: 1796083200 }] } };
  function sharedStripe() {
    const calls: string[] = [];
    const stripe = {
      subscriptions: { retrieve: async () => shared, update: async (id: string) => { calls.push(`cancel:${id}`); return shared; } },
      subscriptionItems: { del: async (id: string) => { calls.push(`remove:${id}`); return {}; } },
    } as unknown as Pick<Stripe, "subscriptions" | "subscriptionItems">;
    return { stripe, calls };
  }
  it("säger upp bara tilläggsraden, projektet fortsätter", async () => {
    const { stripe, calls } = sharedStripe();
    const result = await scheduleDocumentsCancellation(stripe, "sub_1");
    expect(calls).toEqual(["remove:si_addon"]);
    expect(result?.documents_addon_period_end).toBe("2026-12-01T00:00:00.000Z");
  });
  it("avslutar båda med en uppsägning när projektet sägs upp", async () => {
    const { stripe, calls } = sharedStripe();
    const result = await scheduleProjectCancellation(stripe, { stripe_subscription_id: "sub_1", documents_addon_subscription_id: "sub_1" });
    expect(calls).toEqual(["cancel:sub_1"]);
    expect(result.documents_addon_cancel_at_period_end).toBe(true);
  });
});
