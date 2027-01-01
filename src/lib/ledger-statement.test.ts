import { describe, expect, it } from "vitest";
import { defaultVoucherYear, yearStatement } from "./ledger-statement";

const accounts = [
  { account_number: "1931", name: "Bank", account_type: "asset" },
  { account_number: "2081", name: "Aktiekapital", account_type: "equity" },
  { account_number: "2099", name: "Årets resultat", account_type: "equity" },
  { account_number: "2440", name: "Leverantörsskulder", account_type: "liability" },
  { account_number: "3010", name: "Försäljning", account_type: "revenue" },
  { account_number: "6990", name: "Övriga kostnader", account_type: "expense" },
  { account_number: "8999", name: "Årets resultat", account_type: "expense" },
];
const vouchers = [
  { id: "a", voucher_date: "2026-02-19" },
  { id: "b", voucher_date: "2026-06-01" },
  { id: "c", voucher_date: "2026-09-01" },
  { id: "close", voucher_date: "2026-12-31" },
  { id: "d", voucher_date: "2027-02-01" },
];
const l = (voucher_id: string, account_number: string, debit: number, credit: number) => ({ voucher_id, account_number, debit, credit });
const open = [
  l("a", "1931", 25000, 0), l("a", "2081", 0, 25000),
  l("b", "1931", 1000, 0), l("b", "3010", 0, 1000),
  l("c", "6990", 13496.66, 0), l("c", "1931", 0, 6352.66), l("c", "2440", 0, 7144),
];
const closing = [l("close", "2099", 12496.66, 0), l("close", "8999", 0, 12496.66)];

describe("Resultat & balans", () => {
  it("tar med föregående års utgående balanser som ingående i ett år utan verifikat", () => {
    const r = yearStatement([...open, ...closing], vouchers, accounts, "2027");
    expect(r.assetsTotal).toBeCloseTo(19647.34, 2);
    expect(r.equity.map((e) => [e.account_number, Math.round(e.amount * 100) / 100])).toEqual([["2081", 25000], ["2099", -12496.66]]);
    expect(r.liabilitiesTotal).toBeCloseTo(7144, 2);
    expect(r.revenue).toEqual([]);
    expect(r.expense).toEqual([]);
    expect(r.result).toBe(0);
    expect(r.unbookedResult).toBe(0);
    expect(r.earlierUnbookedResult).toBe(0);
    expect(Math.abs(r.diff)).toBeLessThan(0.005);
  });
  it("visar det stängda årets verkliga resultat trots bokslutsverifikatet, utan att räkna det dubbelt", () => {
    const r = yearStatement([...open, ...closing], vouchers, accounts, "2026");
    expect(r.result).toBeCloseTo(-12496.66, 2);
    expect(r.expense.some((e) => e.account_number === "8999")).toBe(false);
    expect(r.unbookedResult).toBe(0);
    expect(Math.abs(r.diff)).toBeLessThan(0.005);
  });
  it("balanserar även innan resultatet förts om, i både året och året efter", () => {
    const y26 = yearStatement(open, vouchers, accounts, "2026");
    expect(y26.unbookedResult).toBeCloseTo(-12496.66, 2);
    expect(Math.abs(y26.diff)).toBeLessThan(0.005);
    const y27 = yearStatement([...open, l("d", "1931", 500, 0), l("d", "3010", 0, 500)], vouchers, accounts, "2027");
    expect(y27.earlierUnbookedResult).toBeCloseTo(-12496.66, 2);
    expect(y27.result).toBeCloseTo(500, 2);
    expect(y27.unbookedResult).toBeCloseTo(500, 2);
    expect(Math.abs(y27.diff)).toBeLessThan(0.005);
  });
  it("förväljer innevarande år i verifikatlistan och hoppar över arkiverade år", () => {
    expect(defaultVoucherYear(2027, [2026])).toBe("2027");
    expect(defaultVoucherYear(2027, [])).toBe("2027");
    expect(defaultVoucherYear(2027, [2026, 2027])).toBe("2028");
  });
});
