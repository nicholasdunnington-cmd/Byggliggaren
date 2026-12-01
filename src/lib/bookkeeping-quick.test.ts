import { describe, expect, it } from "vitest";
import { buildQuickPosting, defaultQuickVat, recurringPostingChoices, parsePaidAmount, quickAccounts } from "./bookkeeping-quick";

const template = [{ account_number: "1931" }, { account_number: "6540" }];
describe("återkommande kostnader", () => {
  it("väljer omvänd moms automatiskt från Lovables befintliga konton", () => {
    const lovable = ["1931", "6540", "2614", "2615"].map((account_number) => ({ account_number }));
    expect(defaultQuickVat(lovable)).toBe("reverse");
    expect(buildQuickPosting("167,24", lovable, defaultQuickVat(lovable))).toEqual([
      { account_number: "1931", debit: "", credit: "167.24" },
      { account_number: "6540", debit: "167.24", credit: "" },
      { account_number: "2614", debit: "41.81", credit: "" },
      { account_number: "2615", debit: "", credit: "41.81" },
    ]);
  });
  it("hämtar Google som snabbval från tidigare bokning utan att ändra originalet", () => {
    const vouchers = [{ id: "64", description: "Betalning google", voucher_date: "2026-10-31", voucher_number: 64 }];
    const lines = [
      { voucher_id: "64", account_number: "1931", debit: 0, credit: 5108.07 },
      { voucher_id: "64", account_number: "5910", debit: 5108.07, credit: 0 },
      { voucher_id: "64", account_number: "2614", debit: 1277.02, credit: 0 },
      { voucher_id: "64", account_number: "2615", debit: 0, credit: 1277.02 },
      { voucher_id: "64", account_number: "2641", debit: 0, credit: 0 },
    ];
    const before = JSON.stringify({ vouchers, lines });
    const choice = recurringPostingChoices([], vouchers, lines)[0];
    if (!choice) throw new Error("Google-snabbval saknas");
    expect(defaultQuickVat(choice.lines)).toBe("reverse");
    expect(buildQuickPosting("5108,07", choice.lines, defaultQuickVat(choice.lines))).toEqual([
      { account_number: "1931", debit: "", credit: "5108.07" },
      { account_number: "5910", debit: "5108.07", credit: "" },
      { account_number: "2614", debit: "1277.02", credit: "" },
      { account_number: "2615", debit: "", credit: "1277.02" },
    ]);
    expect(JSON.stringify({ vouchers, lines })).toBe(before);
  });
  it("behåller separata momsval för svensk moms och momsfri kostnad", () => {
    expect(defaultQuickVat([...template, { account_number: "2641" }])).toBe("25");
    expect(defaultQuickVat(template)).toBe("none");
  });
  it("använder senaste uppsättningen konton och duplicerar inte befintliga mallar", () => {
    const vouchers = [
      { id: "old", description: "Google", voucher_date: "2026-09-30", voucher_number: 1 },
      { id: "new", description: "Google", voucher_date: "2026-10-31", voucher_number: 2 },
    ];
    const lines = vouchers.flatMap((v) => [
      { voucher_id: v.id, account_number: "1931", debit: 0, credit: 100 },
      { voucher_id: v.id, account_number: v.id === "new" ? "5910" : "6540", debit: 100, credit: 0 },
    ]);
    expect(recurringPostingChoices([], vouchers, lines).map((c) => c.id)).toEqual(["history:new"]);
    expect(recurringPostingChoices([{ id: "template", name: "Google", lines: [] }], vouchers, lines).map((c) => c.id)).toEqual(["template"]);
  });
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