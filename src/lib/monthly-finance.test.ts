import { describe, expect, it } from "vitest";
import { monthlyFinance, type FinanceLine } from "./monthly-finance";

const line = (account_number: string, account_type: string, debit: number, credit: number, voucher_date = "2026-01-15"): FinanceLine => ({ account_number, account_type, debit, credit, voucher_date });
describe("bokförd månadsekonomi", () => {
  it("räknar bokförda intäkter minus bokförda kostnader per månad", () => {
    const rows = monthlyFinance(2026, [line("3010", "revenue", 0, 1000), line("6540", "expense", 300, 0), line("3010", "revenue", 0, 200, "2026-02-01")]);
    expect(rows[0]).toMatchObject({ revenue: 1000, costs: 300, result: 700 });
    expect(rows[1]).toMatchObject({ revenue: 200, costs: 0, result: 200 });
    expect(rows).toHaveLength(12);
  });
  it("räknar inte moms, balanskonton, finansiella poster eller skatt som rörelse", () => {
    const rows = monthlyFinance(2026, [line("2611", "liability", 0, 250), line("1930", "asset", 1250, 0), line("8310", "revenue", 0, 50), line("8420", "expense", 25, 0), line("8910", "expense", 100, 0)]);
    expect(rows[0]).toMatchObject({ revenue: 0, costs: 0, result: 0, entries: 0 });
  });
  it("bevarar krediteringar och negativa resultat i rätt år", () => {
    const rows = monthlyFinance(2026, [line("3010", "revenue", 100, 0), line("6540", "expense", 300, 50), line("3010", "revenue", 0, 999, "2025-01-15")]);
    expect(rows[0]).toMatchObject({ revenue: -100, costs: 250, result: -350 });
  });
  it("summerar ören utan avrundningsdrift", () => {
    expect(monthlyFinance(2026, [line("3010", "revenue", 0, 0.1), line("3010", "revenue", 0, 0.2)])[0].revenue).toBe(0.3);
  });
});