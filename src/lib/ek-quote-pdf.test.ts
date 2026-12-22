import { describe, expect, it } from "vitest";
import { buildEkQuotePdf, EK_TERMS_SOURCE_URL, quoteSections, quoteTerms, termsSummary, type EkQuote } from "./ek-quote-pdf";

const quote: EkQuote = { firm_name: "Bergs Bygg AB", firm_org_nr: "556123-4567", customer_name: "Anna", address: "Storgatan 1", description: "Byte av kök", price_model: "lopande", hourly_rate: 680, fixed_price: null, material_markup_pct: 12 };
describe("offertens PDF", () => {
  it("återger avtalets timpris och materialpåslag under formulärets rubriker", () => {
    const sections = quoteSections(quote);
    const price = sections.find(s => s.title === "D. Pris")?.text;
    expect(price).toContain("680 kr/timme inkl. moms");
    expect(price).toContain("12 %");
    expect(sections.find(s => s.title === "A. Parter")?.text).toContain("Bergs Bygg AB, org.nr 556123-4567");
    expect(sections.find(s => s.title === "B. Omfattning")?.text).toContain("Storgatan 1");
    expect(sections.some(s => s.title === "F. Tider")).toBe(false);
    expect(quoteSections({ ...quote, end_date: "2027-01-12" }).find(s => s.title === "F. Tider")?.text).toContain("12 jan. 2027");
  });
  it("visar ROT-underlaget bara när bostadens uppgifter finns", () => {
    expect(quoteSections(quote).some(s => s.title === "E. ROT-avdrag")).toBe(false);
    const rot = quoteSections({ ...quote, housing_type: "villa", property_designation: "Älta 63:14" }).find(s => s.title === "E. ROT-avdrag")?.text;
    expect(rot).toContain("Fastighetsbeteckning: Älta 63:14");
    expect(rot).toContain("aldrig på material");
  });
  it("anger tydligt om jobbet ger ROT, med förbehållet om Skatteverkets beslut", () => {
    const section = (rot_eligible: boolean) => quoteSections({ ...quote, rot_eligible }).find(s => s.title === "E. ROT-avdrag")?.text ?? "";
    expect(section(true)).toContain("kan ge rätt till ROT-avdrag");
    expect(section(true)).toContain("ska beställaren betala motsvarande belopp till hantverkaren");
    expect(section(false)).toContain("inte ger rätt till ROT-avdrag");
    expect(section(false)).not.toContain("Skatteverket");
  });
  it("skapar en riktig PDF även med långa beskrivningar", async () => {
    const { PDFDocument } = await import("pdf-lib");
    const blob = await buildEkQuotePdf({ ...quote, description: "Arbetet omfattar montering och målning. ".repeat(200) });
    const pdf = await PDFDocument.load(await blob.arrayBuffer());
    expect(blob.type).toBe("application/pdf");
    expect(pdf.getPageCount()).toBeGreaterThan(1);
  });
  it("ger bara avtal med Hantverkarformuläret 17 betalnings- och ändringsvillkor", () => {
    const titles = (q: EkQuote) => quoteSections(q).map(s => s.title);
    expect(titles(quote)).toEqual(["A. Parter", "B. Omfattning", "D. Pris"]);
    const hf17 = { ...quote, terms_version: "hf17" };
    expect(titles(hf17)).toEqual(["A. Parter", "B. Omfattning", "D. Pris", "G. Ändringar och tilläggsarbeten", "H. Betalning", "Allmänna bestämmelser"]);
    expect(quoteTerms(hf17).find(s => s.title === "H. Betalning")?.text).toContain("inom en månad");
    expect(quoteTerms(hf17)[0]?.text).toContain("samma timpris");
    expect(quoteTerms({ ...hf17, price_model: "fast" })[0]?.text).not.toContain("timpris");
    expect(quoteTerms({ ...hf17, kind: "tillagg" })).toEqual([]);
  });
  it("skriver ut hantverkarens egna villkor och lämnar äldre avtal orörda", () => {
    const hf17 = { ...quote, terms_version: "hf17" };
    const text = (q: EkQuote, title: string) => quoteTerms(q).find(s => s.title === title)?.text ?? "";
    expect(text({ ...hf17, payment_days: 10 }, "H. Betalning")).toContain("inom 10 dagar efter att beställaren mottagit den");
    expect(text({ ...hf17, payment_days: null }, "H. Betalning")).toContain("inom en månad");
    // Utan beloppsgräns gäller alltid skriftligt; med gräns anges beloppet kunden godkänner.
    expect(text(hf17, "G. Ändringar och tilläggsarbeten")).not.toContain("muntligen");
    const limited = text({ ...hf17, oral_change_limit: 2000 }, "G. Ändringar och tilläggsarbeten");
    expect(limited).toContain("avtalas skriftligen");
    expect(limited).toContain("upp till sammanlagt 2 000 kr inkl. moms");
    expect(limited).toContain("avtalas muntligen");
    expect(text({ ...hf17, extra_terms: "  Beställaren står för el.  " }, "Övriga villkor")).toBe("Beställaren står för el.");
    expect(quoteTerms({ ...hf17, extra_terms: "   " }).some(s => s.title === "Övriga villkor")).toBe(false);
    // Egna villkor hamnar före hänvisningen till de allmänna bestämmelserna, och aldrig på ett tillägg.
    expect(quoteSections({ ...hf17, extra_terms: "Beställaren står för el." }).map(s => s.title).slice(-2)).toEqual(["Övriga villkor", "Allmänna bestämmelser"]);
    expect(quoteTerms({ ...hf17, kind: "tillagg", payment_days: 10, extra_terms: "x" })).toEqual([]);
    expect(termsSummary({ payment_days: 14, oral_change_limit: null, extra_terms: "" })).toBe("Betalning 14 dagar · tillägg skriftligen");
    expect(termsSummary({ payment_days: 10, oral_change_limit: 1500, extra_terms: "x" })).toBe("Betalning 10 dagar · småtillägg muntligt upp till 1 500 kr · egna villkor");
  });
  it("länkar till Konsumentverket utan att bifoga originalet", async () => {
    const { PDFDocument, PDFDict, PDFName, PDFString } = await import("pdf-lib");
    const blob = await buildEkQuotePdf({ ...quote, terms_version: "hf17" });
    const pdf = await PDFDocument.load(await blob.arrayBuffer());
    const destinations: string[] = [];
    for (const page of pdf.getPages()) {
      for (const annotation of page.node.Annots()?.asArray() ?? []) {
        const action = pdf.context.lookup(annotation, PDFDict).lookup(PDFName.of("A"), PDFDict);
        destinations.push(action.lookup(PDFName.of("URI"), PDFString).decodeText());
      }
    }
    expect(destinations.length).toBeGreaterThan(0);
    expect(destinations.every(url => url === EK_TERMS_SOURCE_URL)).toBe(true);
    expect(pdf.catalog.has(PDFName.of("Names"))).toBe(false);
  });
});
