import { describe, expect, test } from "vitest";
import { firstRenewalAfterStart, futureStartDate } from "./deferred-start";

const now = Date.parse("2026-10-30T09:00:00Z");

describe("framtida startdatum", () => {
  test("datum efter idag räknas som framtida start", () => expect(futureStartDate("2026-11-15", now)?.toISOString()).toBe("2026-11-15T00:00:00.000Z"));
  test("passerat datum är inte framtida", () => expect(futureStartDate("2026-10-01", now)).toBeNull());
  test("saknat datum är inte framtida", () => expect(futureStartDate(null, now)).toBeNull());
  test("nästa dragning sker 30 dagar efter startdatumet", () =>
    expect(firstRenewalAfterStart(new Date("2026-11-15T00:00:00Z")).toISOString()).toBe("2026-12-15T00:00:00.000Z"));
});
