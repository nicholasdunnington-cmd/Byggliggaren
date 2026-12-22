import { describe, expect, it } from "vitest";
import { hourlyEstimate } from "./ek-hourly-estimate";

describe("internal fixed-price hourly estimate", () => {
  it("divides the labour amount by hours and removes VAT", () => {
    expect(hourlyEstimate(50000, 50, 680)).toEqual({ inclusive: 1000, exclusive: 800, usualTotal: 34000, belowUsual: false });
  });
  it("supports decimal hours", () => {
    expect(hourlyEstimate(1700, 2.5, 680)?.inclusive).toBe(680);
  });
  it("warns only when more than 20 percent below the usual rate", () => {
    expect(hourlyEstimate(27000, 50, 680)?.belowUsual).toBe(true);
    expect(hourlyEstimate(27200, 50, 680)?.belowUsual).toBe(false);
  });
  it("does not invent an estimate without positive hours or an amount", () => {
    expect(hourlyEstimate(50000, 0, 680)).toBeNull();
    expect(hourlyEstimate(null, 50, 680)).toBeNull();
    expect(hourlyEstimate(50000, null, 680)).toBeNull();
  });
  it("shows zero labour and works without a comparison rate", () => {
    expect(hourlyEstimate(0, 50, null)).toEqual({ inclusive: 0, exclusive: 0, usualTotal: null, belowUsual: false });
  });
});