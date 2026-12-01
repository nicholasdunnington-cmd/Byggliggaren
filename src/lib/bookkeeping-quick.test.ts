import { describe, expect, it } from "vitest";
import { buildQuickPosting, parsePaidAmount, quickAccounts } from "./bookkeeping-quick";

const template = [{ account_number: "1931" }, { account_number: "6540" }];
describe("återkommande kostnader", () => {
  it("fördelar 1 250 kr inklusive 25 procent moms", () => {
    expect(buildQuickPosting("1 250,00", template, "25")).toEqual([
      { account_number: "1931", debit: "", credit: "1250.00" },
      { account_number: "6540", debit: "1000.00", credit: "" },
      { account_number: "2641", debit: "250.00", credit: "" },
    ]);
  });
  it("behåller hela bankdragningen vid omvänd moms", () => {
    expect(buildQuickPosting("1000", template, "reverse")).toEqual([
      { account_number: "1931", debit: "", credit: "1000.00" },
      { account_number: "6540", debit: "1000.00", credit: "" },
      { account_number: "2614", debit: "250.00", credit: "" },
      { account_number: "2615", debit: "", credit: "250.00" },
    ]);
  });
  it("lägger inte på moms för en momsfri bankavgift", () => {
    expect(buildQuickPosting("99", [{ account_number: "1931" }, { account_number: "6570" }], "none")).toEqual([
      { account_number: "1931", debit: "", credit: "99.00" },
      { account_number: "6570", debit: "99.00", credit: "" },
    ]);
  });
  it.each(["none", "25", "12", "6", "reverse"] as const)("balanserar på öret med momsval %s", (vat) => {
    const lines = buildQuickPosting("99,99", template, vat);
    const debit = lines.reduce((s, l) => s + Math.round(Number(l.debit) * 100), 0);
    const credit = lines.reduce((s, l) => s + Math.round(Number(l.credit) * 100), 0);
    expect(debit).toBe(credit);
    expect(lines[0]?.credit).toBe("99.99");
  });
  it.each(["", "0", "-1", "12abc", "1,234", "Infinity"])("avvisar ogiltigt belopp %s", (value) => {
    expect(() => parsePaidAmount(value)).toThrow();
  });
  it("använder inte försäljningsmallar som kostnadsmallar", () => {
    expect(quickAccounts([{ account_number: "1941" }, { account_number: "3001" }])).toBeNull();
    expect(() => buildQuickPosting("100", [], "25")).toThrow();
  });
});