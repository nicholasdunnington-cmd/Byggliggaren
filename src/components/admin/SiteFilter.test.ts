import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { adminSiteValue, matchesSite } from "./SiteFilter";

const expect = (actual: unknown) => ({ toBe: (expected: unknown) => assert.equal(actual, expected) });

describe("superadminens tre sajter", () => {
  test("Entreprenadkoll visas bara under sitt eget sajtval eller alla", () => {
    expect(matchesSite("entreprenadkoll", "entreprenadkoll")).toBe(true);
    expect(matchesSite("byggliggaren", "entreprenadkoll")).toBe(false);
    expect(matchesSite("personalloggen", "entreprenadkoll")).toBe(false);
    expect(matchesSite("all", "entreprenadkoll")).toBe(true);
  });
  test("Pizzaregistret ingår inte i superadminens filtrerade listor", () => {
    expect(matchesSite("all", "pizza")).toBe(false);
    expect(matchesSite("byggliggaren", "pizza")).toBe(false);
  });
  test("gamla sparade pizzaval återgår till Alla sajter", () => {
    expect(adminSiteValue("pizza")).toBe("all");
    expect(adminSiteValue("entreprenadkoll")).toBe("entreprenadkoll");
  });
  test("saknad äldre sajtmarkering räknas fortsatt som Byggliggaren", () => {
    expect(matchesSite("byggliggaren", null)).toBe(true);
    expect(matchesSite("entreprenadkoll", null)).toBe(false);
  });
});