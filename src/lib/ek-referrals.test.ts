import { describe, expect, it } from "vitest";
import { earnsReferralMonth, postponeReferralPayment, referralMonthEnd, referralLinks } from "./ek-referrals";

const invoice = { livemode: true, status: "paid", amount_paid: 41125, parent: { subscription_details: { metadata: { product: "entreprenadkoll" }, subscription: "sub_test" } } };
describe("Entreprenadkoll referrals", () => {
  it("postpones the next payment one calendar month, including short months", () => {
    expect(new Date(referralMonthEnd(Date.parse("2027-01-31T12:00:00Z") / 1000) * 1000).toISOString()).toBe("2027-02-28T12:00:00.000Z");
    expect(new Date(referralMonthEnd(Date.parse("2026-12-22T12:00:00Z") / 1000) * 1000).toISOString()).toBe("2027-01-22T12:00:00.000Z");
  });
  it("replays a lost response without adding another month", async () => {
    let lastReward: string | undefined;
    let paymentDate = 100;
    let calls = 0;
    const apply = async (date: number, id: string) => { paymentDate = date; lastReward = id; calls++; throw new Error("reply lost"); };
    await expect(postponeReferralPayment({ rewardId: "reward-1", target: 200, appliedRewardId: lastReward, apply })).rejects.toThrow("reply lost");
    await postponeReferralPayment({ rewardId: "reward-1", target: 200, appliedRewardId: lastReward, apply });
    expect(paymentDate).toBe(200);
    expect(calls).toBe(1);
  });
  it("earns one month at the first real payment", () => { expect(earnsReferralMonth(invoice, "live", 0)).toBe(true); });
  it("does not reward recurring payments", () => { expect(earnsReferralMonth(invoice, "live", 1)).toBe(false); });
  it("does not reward free trials or unpaid invoices", () => {
    expect(earnsReferralMonth({ ...invoice, amount_paid: 0 }, "live", 0)).toBe(false);
    expect(earnsReferralMonth({ ...invoice, status: "open" }, "live", 0)).toBe(false);
  });
  it("never rewards sandbox payments", () => {
    expect(earnsReferralMonth(invoice, "sandbox", 0)).toBe(false);
    expect(earnsReferralMonth({ ...invoice, livemode: false }, "live", 0)).toBe(false);
  });
  it("does not reward other brands", () => {
    expect(earnsReferralMonth({ ...invoice, parent: { subscription_details: { metadata: { product: "construction" }, subscription: "sub_test" } } }, "live", 0)).toBe(false);
  });
  it("sends invitations from the user's own SMS and email with the same personal EK link", () => {
    const links = referralLinks("test-code", "+46 70-1234567", "friend@example.com", "Testa med mig");
    expect(links.url).toBe("https://entreprenadkoll.se/logga-in?ref=test-code");
    expect(links.sms).toBe(`sms:+46701234567?body=${encodeURIComponent(links.body)}`);
    expect(links.email).toContain("mailto:friend%40example.com?");
    expect(decodeURIComponent(links.email)).toContain("Testa med mig\n\nhttps://entreprenadkoll.se/logga-in?ref=test-code");
    expect(links.body).not.toContain("Byggliggaren");
  });
});