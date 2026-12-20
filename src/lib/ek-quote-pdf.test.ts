import { describe, expect, it } from "vitest";
import { buildEkQuotePdf, quoteSections, type EkQuote } from "./ek-quote-pdf";

const quote: EkQuote = { firm_name: "Bergs Bygg AB", firm_org_nr: "556123-4567", customer_name: "Anna", address: "Storgatan 1", description: "Byte av kök", price_model: "lopande", hourly_rate: 680, fixed_price: null, material_markup_pct: 12 };
describe("offertens PDF", () => {
  it("återger avtalets timpris och materialpåslag utan extra villkor", () => {
    const sections = quoteSections(quote);
    expect(sections.find(s => s.title === "Pris och material")?.text).toContain("680 kr/timme inkl. moms");
    expect(sections.find(s => s.title === "Pris och material")?.text).toContain("12 %");
    expect(sections.some(s => s.title === "Tidsram")).toBe(false);
    expect(quoteSections({ ...quote, end_date: "2027-01-12" }).find(s => s.title === "Tidsram")?.text).toContain("12 jan. 2027");
  });
  it("skapar en riktig PDF även med långa beskrivningar", async () => {
    const { PDFDocument } = await import("pdf-lib");
    const blob = await buildEkQuotePdf({ ...quote, description: "Arbetet omfattar montering och målning. ".repeat(200) });
    const pdf = await PDFDocument.load(await blob.arrayBuffer());
    expect(blob.type).toBe("application/pdf");
    expect(pdf.getPageCount()).toBeGreaterThan(1);
  });
  it("lägger inte till branschvillkor på äldre avtal", () => {
    expect(quoteSections(quote).some(s => s.title === "Tillhörande branschvillkor")).toBe(false);
    expect(quoteSections({ ...quote, terms_version: "hf17" }).find(s => s.title === "Tillhörande branschvillkor")?.text).toContain("Hantverkarformuläret 17");
  });
});