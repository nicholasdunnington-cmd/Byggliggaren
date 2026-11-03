import { describe, expect, it } from "vitest";
import { weekActivationUpdate } from "./admin-activation";

describe("complimentary admin week", () => {
  it("activates immediately for exactly seven days, without renewal", () => {
    expect(weekActivationUpdate("byggliggaren", new Date("2026-11-03T11:04:00Z"))).toEqual({
      active: true,
      current_period_end: "2026-11-10T11:04:00.000Z",
      cancel_at_period_end: true,
    });
  });
  it("keeps seven days across month and year boundaries", () => {
    expect(weekActivationUpdate("byggliggaren", new Date("2026-12-29T11:04:00Z")).current_period_end)
      .toBe("2027-01-05T11:04:00.000Z");
  });
  it.each(["pizza", "personalloggen", null])("does not enable weekly activation for %s", (brand) => {
    expect(() => weekActivationUpdate(brand)).toThrow("endast tillgänglig för Byggliggaren");
  });
});