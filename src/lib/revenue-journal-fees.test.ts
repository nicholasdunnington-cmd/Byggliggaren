import { describe, expect, it } from "vitest";
import { stripeCostOre, totalStripeCostOre } from "./revenue-journal-fees";

describe("Stripe costs in the revenue journal", () => {
  it("counts the card fee on a payment", () => {
    expect(stripeCostOre({ type: "charge", amount: 37375, fee: 1227 })).toBe(1227);
  });

  it("counts a separate Stripe billing fee even though its fee field is 0", () => {
    expect(stripeCostOre({ type: "stripe_fee", amount: -262, fee: 0 })).toBe(262);
  });

  it("does not count payouts or adjustments that net to zero as costs", () => {
    expect(stripeCostOre({ type: "payout", amount: -914985, fee: 0 })).toBe(0);
    expect(
      totalStripeCostOre([
        { type: "adjustment", amount: 29900, fee: -20000 },
        { type: "adjustment", amount: -29900, fee: 20000 },
      ]),
    ).toBe(0);
  });

  it("sums card fees and billing fees for the month", () => {
    expect(
      totalStripeCostOre([
        { type: "charge", amount: 37375, fee: 1227 },
        { type: "payment", amount: 37375, fee: 741 },
        { type: "stripe_fee", amount: -523, fee: 0 },
        { type: "payout", amount: -100000, fee: 0 },
      ]),
    ).toBe(2491);
  });
});
