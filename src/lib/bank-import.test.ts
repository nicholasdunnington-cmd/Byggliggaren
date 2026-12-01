import { describe, expect, it } from "vitest";
import { buildBankPosting, closingBalance, incomingChoices, matchBankRows, parseBankAmount, parseBankCsv, suggestChoice } from "./bank-import";

const lovable = { id: "t1", name: "Betalning datatjänst Lovable", lines: ["1931", "6540", "2614", "2615"].map((account_number) => ({ account_number, is_debit: account_number !== "1931" && account_number !== "2615" })) };

describe("kontoutdrag som grund för månadens verifikat", () => {
  it("läser datum, text, belopp och saldo oavsett avgränsare och talformat", () => {
    const csv = parseBankCsv('\uFEFFDatum;Text;Belopp;Saldo\n2026-11-28;Lovable;-170,34;19 667,86\n2026-11-01;"Stripe; utbetalning";9 149,85;21 000,00\n');
    expect(csv.rows.map((r) => [r.date, r.text, r.amountOre])).toEqual([
      ["2026-11-01", "Stripe; utbetalning", 914985],
      ["2026-11-28", "Lovable", -17034],
    ]);
    expect(csv.closingBalanceOre).toBe(1966786);
    expect(parseBankCsv("Date,Description,Amount\n28/11/2026,Google,-5000.00\n").rows[0]).toMatchObject({ date: "2026-11-28", amountOre: -500000 });
    expect(parseBankAmount("1.234,56")).toBe(123456);
    expect(parseBankAmount("−5 000")).toBe(-500000);
  });
  it("håller isär två likadana köp samma dag men ger samma rad samma id vid ny import", () => {
    const text = "Datum;Text;Belopp\n2026-11-26;Lovable;-170,53\n2026-11-26;Lovable;-170,53\n";
    const a = parseBankCsv(text).rows.map((r) => r.fingerprint);
    expect(new Set(a).size).toBe(2);
    expect(parseBankCsv(text).rows.map((r) => r.fingerprint)).toEqual(a);
  });
  it("läser Lunars export med tid, balans och transaktions-id", () => {
    const csv = parseBankCsv(
      '\uFEFFDatum,Tid,Titel,Belopp,Balans,Transaktions-ID\n' +
        '2026-12-01,06:33,STRIPE STRIP,"11 443,82","19 668,19",aaa-1\n' +
        '2026-11-27,21:12,LOVABLE,"-170,53","8 394,71",aaa-2\n' +
        '2026-11-27,20:57,LOVABLE,"-170,53","8 565,24",aaa-3\n' +
        '2026-11-18,21:40,GOOGLE*ADS8483612086,"-5 000,00","9 466,97",aaa-4\n',
    );
    expect(csv.rows.map((r) => [r.date, r.text, r.amountOre, r.balanceOre, r.fingerprint])).toEqual([
      ["2026-11-18", "GOOGLE*ADS8483612086", -500000, 946697, "id:aaa-4"],
      ["2026-11-27", "LOVABLE", -17053, 856524, "id:aaa-3"],
      ["2026-11-27", "LOVABLE", -17053, 839471, "id:aaa-2"],
      ["2026-12-01", "STRIPE STRIP", 1144382, 1966819, "id:aaa-1"],
    ]);
    expect([csv.closingDate, csv.closingBalanceOre]).toEqual(["2026-12-01", 1966819]);
  });
  it("stoppar en fil utan belopp", () => {
    expect(() => parseBankCsv("Datum;Text\n2026-11-01;Lovable\n")).toThrow("Hittade inte kolumnerna");
  });
  it("matchar varje bankrad mot högst ett redan bokfört verifikat", () => {
    const vouchers = [{ id: "v76", voucher_date: "2026-11-26" }, { id: "v77", voucher_date: "2026-11-26" }, { id: "old", voucher_date: "2026-10-01" }];
    const lines = ["v76", "v77", "old"].map((voucher_id) => ({ voucher_id, account_number: "1931", debit: 0, credit: 170.53 }));
    const rows = ["a", "b", "c"].map((id) => ({ id, date: "2026-11-27", amountOre: -17053, voucherId: null }));
    const m = matchBankRows(rows, vouchers, lines);
    expect(m.size).toBe(2);
    expect(new Set(m.values())).toEqual(new Set(["v76", "v77"]));
  });
  it("föreslår kontering från tidigare bokning och låter okända texter vara utan gissning", () => {
    expect(suggestChoice("LOVABLE.DEV 12345", [lovable])).toBe(lovable);
    expect(suggestChoice("ICA Nära", [lovable])).toBeNull();
    expect(buildBankPosting(-17034, lovable)).toEqual([
      { account_number: "1931", debit: "", credit: "170.34" },
      { account_number: "6540", debit: "170.34", credit: "" },
      { account_number: "2614", debit: "42.59", credit: "" },
      { account_number: "2615", debit: "", credit: "42.59" },
    ]);
  });
  it("bokför insättning från Stripe mot samma konto som tidigare", () => {
    const vouchers = [{ id: "v83", voucher_date: "2026-12-01", description: "Överföring Stripe till Lunar", voucher_number: 83 }];
    const lines = [
      { voucher_id: "v83", account_number: "1931", debit: 11443.82, credit: 0 },
      { voucher_id: "v83", account_number: "1941", debit: 0, credit: 11443.82 },
      { voucher_id: "v83", account_number: "6571", debit: 0, credit: 0 },
    ];
    const choice = suggestChoice("Stripe Payments", incomingChoices(vouchers, lines));
    expect(buildBankPosting(72782, choice!)).toEqual([
      { account_number: "1931", debit: "727.82", credit: "" },
      { account_number: "1941", debit: "", credit: "727.82" },
    ]);
    expect(() => buildBankPosting(72782, lovable)).toThrow();
  });
  it("hittar utgående saldo oavsett radernas ordning i filen", () => {
    const rows = [
      { date: "2026-11-30", amountOre: -10000, balanceOre: 1966786 },
      { date: "2026-11-30", amountOre: 50000, balanceOre: 1976786 },
      { date: "2026-11-29", amountOre: -100, balanceOre: 1926786 },
    ];
    expect(closingBalance(rows)).toEqual({ date: "2026-11-30", balanceOre: 1966786 });
    expect(closingBalance([...rows].reverse())).toEqual({ date: "2026-11-30", balanceOre: 1966786 });
    expect(closingBalance([{ date: "2026-11-30", amountOre: 1, balanceOre: null }])).toBeNull();
  });
});
