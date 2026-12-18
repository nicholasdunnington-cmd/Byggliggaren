import { describe, expect, it } from "vitest";
import { isDueForLedgerPurge, ledgerPurgeCreatedBefore, LEDGER_RETENTION_YEARS } from "./ledger-retention";

const ended = { active: false, created_at: "2026-03-01T08:00:00Z", end_date: null };
const at = (iso: string) => Date.parse(iso);

describe("Gallring av personalliggaren", () => {
  it("sparar tre hela kalenderår efter året med sista stämpling", () => {
    expect(LEDGER_RETENTION_YEARS).toBe(3);
    expect(isDueForLedgerPurge(ended, "2026-06-30T12:00:00Z", at("2029-12-31T12:00:00Z"))).toBe(false);
    expect(isDueForLedgerPurge(ended, "2026-06-30T12:00:00Z", at("2030-01-01T12:00:00Z"))).toBe(true);
  });

  it("raderar aldrig inom lagens två år efter kalenderårets utgång", () => {
    expect(isDueForLedgerPurge(ended, "2026-12-31T22:00:00Z", at("2028-12-31T12:00:00Z"))).toBe(false);
  });

  it("raderar aldrig ett aktivt projekt, hur gammalt det än är", () => {
    expect(isDueForLedgerPurge({ ...ended, active: true }, "2020-01-01T12:00:00Z", at("2030-06-01T12:00:00Z"))).toBe(false);
    expect(isDueForLedgerPurge({ ...ended, active: null }, "2020-01-01T12:00:00Z", at("2030-06-01T12:00:00Z"))).toBe(false);
  });

  it("räknar från det senaste av sista stämpling, slutdatum och skapande", () => {
    const withEnd = { ...ended, end_date: "2027-05-01" };
    expect(isDueForLedgerPurge(withEnd, "2026-06-30T12:00:00Z", at("2030-06-01T12:00:00Z"))).toBe(false);
    expect(isDueForLedgerPurge(withEnd, "2026-06-30T12:00:00Z", at("2031-01-02T12:00:00Z"))).toBe(true);
    expect(isDueForLedgerPurge(ended, null, at("2030-01-02T12:00:00Z"))).toBe(true);
  });

  it("räknar årsskiftet i svensk tid", () => {
    // 2026-12-31 23:30 UTC är redan 2027 i Sverige.
    expect(isDueForLedgerPurge(ended, "2026-12-31T23:30:00Z", at("2030-06-01T12:00:00Z"))).toBe(false);
    expect(isDueForLedgerPurge(ended, "2026-12-31T23:30:00Z", at("2031-01-01T12:00:00Z"))).toBe(true);
  });

  it("förfiltret släpper bara igenom projekt som kan ha gått ur spartiden", () => {
    expect(ledgerPurgeCreatedBefore(at("2030-06-01T12:00:00Z"))).toBe("2027-01-01T00:00:00Z");
  });
});
