import { test, expect } from "vitest";
import { locationAllowance, surelyWithinRadius, withinLocationRadius } from "./location-check";

test("a person inside the radius is always accepted", () => {
  expect(withinLocationRadius(180, 200)).toBe(true);
  expect(withinLocationRadius(200, 200, 0)).toBe(true);
});

test("without a reported margin of error the radius is the hard limit", () => {
  expect(withinLocationRadius(201, 200)).toBe(false);
  expect(withinLocationRadius(201, 200, null)).toBe(false);
  expect(withinLocationRadius(201, 200, Number.NaN)).toBe(false);
});

test("the phone's own margin of error counts in the person's favour", () => {
  // 260 m away with ±120 m: may well be standing on site.
  expect(withinLocationRadius(260, 200, 120)).toBe(true);
  expect(withinLocationRadius(330, 200, 120)).toBe(false);
});

test("a very coarse position never opens the requirement from far away", () => {
  // Allowance is capped at the radius and at 200 m.
  expect(locationAllowance(100, 5000)).toBe(100);
  expect(locationAllowance(1000, 5000)).toBe(200);
  expect(withinLocationRadius(201, 100, 5000)).toBe(false);
  expect(withinLocationRadius(1201, 1000, 5000)).toBe(false);
  expect(withinLocationRadius(1200, 1000, 5000)).toBe(true);
});

test("a fix is only 'surely inside' when the whole margin fits in the radius", () => {
  expect(surelyWithinRadius(50, 200, 100)).toBe(true);
  expect(surelyWithinRadius(150, 200, 100)).toBe(false);
});
