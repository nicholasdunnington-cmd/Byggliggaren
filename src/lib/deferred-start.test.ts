import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { firstRenewalAfterStart, futureStartDate } from "./deferred-start";

const now = Date.parse("2026-10-30T09:00:00Z");

describe("framtida startdatum", () => {
  it("datum efter idag räknas som framtida start", () => assert.equal(futureStartDate("2026-11-15", now)?.toISOString(), "2026-11-15T00:00:00.000Z"));
  it("passerat datum är inte framtida", () => assert.equal(futureStartDate("2026-10-01", now), null));
  it("saknat datum är inte framtida", () => assert.equal(futureStartDate(null, now), null));
  it("nästa dragning sker 30 dagar efter startdatumet", () =>
    assert.equal(firstRenewalAfterStart(new Date("2026-11-15T00:00:00Z")).toISOString(), "2026-12-15T00:00:00.000Z"));
});
