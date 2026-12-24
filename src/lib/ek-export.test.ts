import { describe, expect, it } from "vitest";
import { exportCsv, exportRow, isOverdue, paidByMonth, type EkExportJob } from "./ek-export";

const job = (over: Partial<EkExportJob> = {}): EkExportJob => ({ id: "1", customer_name: "Anna Ek", address: "Storgatan 1, Umeå", description: "Kakla badrum", price_model: "fast", fixed_price: 50_000, hourly_rate: null, material_price: 10_000, status: "klart", total_hours: null, material_total: null, rot_eligible: true, payment_days: 14, ...over });

describe("fil till bokföringsprogrammet", () => {
  it("delar upp ett fast pris i arbete, material och moms som summerar till totalen", () => {
    const row = exportRow(job(), []);
    expect(row).toMatchObject({ total: 50_000, totalExVat: 40_000, vat: 10_000, materialExVat: 8_000, labourExVat: 32_000, rot: "Ja", paymentDays: 14 });
  });
  it("räknar med godkända tillägg men inte väntande", () => {
    const row = exportRow(job(), [
      { description: "Extra", price_model: "fast", fixed_price: 5_000, hourly_rate: null, status: "godkant" },
      { description: "Väntar", price_model: "fast", fixed_price: 9_000, hourly_rate: null, status: "skickat" },
    ]);
    expect(row?.total).toBe(55_000);
  });
  it("ger ingen rad för löpande räkning utan ifyllda timmar", () => {
    expect(exportRow(job({ price_model: "lopande", fixed_price: null, hourly_rate: 800, material_price: null }), [])).toBeNull();
    expect(exportRow(job({ price_model: "lopande", fixed_price: null, hourly_rate: 800, material_price: null, total_hours: 10, material_markup_pct: 0 }), [])?.total).toBe(8_000);
  });
  it("skriver en rad per jobb med semikolon och oskadliggör formler", () => {
    const row = exportRow(job({ customer_name: "=SUM(A1)", description: "Rad; med \"citat\"" }), []);
    const csv = exportCsv(row ? [row] : []);
    expect(csv.startsWith("\uFEFFKund;Jobbadress;")).toBe(true);
    const line = csv.split("\r\n")[1] ?? "";
    expect(line.startsWith("'=SUM(A1);")).toBe(true);
    expect(line).toContain("\"Rad; med \"\"citat\"\"\"");
    expect(line.endsWith(";32000;8000;40000;10000;50000;Ja;14;0")).toBe(true);
  });
  it("standardvillkoret är 30 dagar när jobbet saknar eget", () => {
    expect(exportRow(job({ payment_days: null }), [])?.paymentDays).toBe(30);
  });
});

describe("förfallen faktura", () => {
  const now = new Date("2027-02-01T12:00:00Z");
  it("är förfallen först när betalningstiden gått ut och jobbet inte är betalt", () => {
    expect(isOverdue({ invoiced_at: "2027-01-10T12:00:00Z", payment_days: 14 }, now)).toBe(true);
    expect(isOverdue({ invoiced_at: "2027-01-20T12:00:00Z", payment_days: 14 }, now)).toBe(false);
    expect(isOverdue({ invoiced_at: "2027-01-10T12:00:00Z", payment_days: 14, paid_at: "2027-01-30T12:00:00Z" }, now)).toBe(false);
    expect(isOverdue({ invoiced_at: null }, now)).toBe(false);
  });
});

describe("betalda jobb per månad", () => {
  it("grupperar nyast först", () => {
    const groups = paidByMonth([{ id: "a", paid_at: "2026-11-03T10:00:00Z" }, { id: "b", paid_at: "2026-12-20T10:00:00Z" }, { id: "c", paid_at: "2026-12-02T10:00:00Z" }]);
    expect(groups.map(g => [g.month, g.rows.map(r => r.id)])).toEqual([["december 2026", ["b", "c"]], ["november 2026", ["a"]]]);
  });
});
