import { describe, expect, it } from "vitest";
import { buildEkQuotePdf, firmContactLines, quoteMetaLines, quoteSections, quoteTerms, termsSummary, timeLines, type EkQuote } from "./ek-quote-pdf";

const old: EkQuote = { firm_name: "Bergs Bygg AB", firm_org_nr: "556123-4567", customer_name: "Anna", address: "Storgatan 1", description: "Byte av kök", price_model: "fast", fixed_price: 50000, hourly_rate: null, terms_version: "hf17", start_date: "2027-01-11", end_date: "2027-01-22" };
const current: EkQuote = { ...old, terms_rev: 2, quote_no: 12, sent_at: "2026-12-24T21:00:00Z" };

describe("offertens uppgifter och standardtexter", () => {
  it("anger offertnummer, datum och 30 dagars giltighet från dagen offerten skickades", () => {
    expect(quoteMetaLines(current, "2027-01-02")).toEqual(["Offertnr 12", "Datum 24 dec. 2026", "Giltig t.o.m. 23 jan. 2027"]);
    // Ett utkast dateras med dagens datum.
    expect(quoteMetaLines({ ...current, sent_at: null }, "2027-01-02")).toEqual(["Offertnr 12", "Datum 2 jan. 2027", "Giltig t.o.m. 1 feb. 2027"]);
  });
  it("visar ingen giltighetstid på godkända offerter, tillägg eller äldre offerter", () => {
    expect(quoteMetaLines({ ...current, approved_at: "2026-12-27T10:00:00Z" }, "2027-01-02")).toEqual(["Offertnr 12", "Datum 24 dec. 2026"]);
    expect(quoteMetaLines({ ...current, kind: "tillagg" }, "2027-01-02")).toEqual(["Offertnr 12", "Datum 24 dec. 2026"]);
    expect(quoteMetaLines({ ...old, quote_no: 3, sent_at: "2026-12-20T10:00:00Z" }, "2027-01-02")).toEqual(["Offertnr 3", "Datum 20 dec. 2026"]);
  });
  it("lägger text om ändrade tider och slutkontroll bara på nya offerter", () => {
    const titles = (q: EkQuote) => quoteSections(q).map(s => s.title);
    expect(titles(old)).not.toContain("Slutkontroll");
    expect(timeLines(old)).toHaveLength(1);
    expect(titles(current)).toContain("Slutkontroll");
    expect(timeLines(current)[1]).toContain("meddelar hantverkaren beställaren så snart som möjligt");
    expect(quoteSections(current).find(s => s.title === "F. Tider")?.text).toContain("Vid försening gäller konsumenttjänstlagen");
    // Utan avtalade dagar finns ingen tidsrubrik att komplettera, och ett tillägg följer sitt avtal.
    expect(timeLines({ ...current, start_date: null, end_date: null })).toEqual([]);
    expect(quoteTerms({ ...current, kind: "tillagg" })).toEqual([]);
  });
  it("skiljer hantverkarens garanti från den lagstadgade reklamationsrätten", () => {
    const terms = quoteTerms({ ...current, withdrawal: "standard", warranty: " 2 år på utfört arbete ", insurance: "Företagsförsäkring hos Exempelbolaget" });
    const titles = terms.map(s => s.title);
    expect(titles.indexOf("Garanti")).toBeGreaterThan(titles.indexOf("Reklamation"));
    const warranty = terms.find(s => s.title === "Garanti")?.text ?? "";
    expect(warranty).toContain("Utöver rätten att reklamera");
    expect(warranty).toContain("2 år på utfört arbete");
    expect(warranty).toContain("begränsar inte beställarens rättigheter enligt lag");
    expect(terms.find(s => s.title === "Ansvarsförsäkring")?.text).toContain("Företagsförsäkring hos Exempelbolaget");
    // Inget står i offerten om garanti eller försäkring som hantverkaren inte själv har fyllt i.
    expect(quoteTerms({ ...current, withdrawal: "standard", warranty: "  ", insurance: "" }).map(s => s.title)).not.toEqual(expect.arrayContaining(["Garanti"]));
    expect(quoteTerms({ ...current, warranty: "", insurance: "" }).some(s => s.title === "Ansvarsförsäkring")).toBe(false);
    expect(termsSummary({ payment_days: 30, warranty: "2 år", insurance: "Ja" })).toContain("garanti · försäkring");
  });
  it("visar bara de kontaktuppgifter som är ifyllda", () => {
    expect(firmContactLines({ firm_contact: "Erik Berg", firm_phone: "070-123 45 67", firm_email: "", firm_address: " " })).toEqual(["Kontakt: Erik Berg", "Tel. 070-123 45 67"]);
    expect(firmContactLines({})).toEqual([]);
    expect(quoteSections({ ...current, firm_email: "erik@bergsbygg.se" }).find(s => s.title === "A. Parter")?.text).toContain("erik@bergsbygg.se");
  });
  it("skapar PDF med underskriftsrader och med digitalt godkännande", async () => {
    const { PDFDocument } = await import("pdf-lib");
    for (const q of [current, { ...current, approved_at: "2026-12-27T10:00:00Z", firm_contact: "Erik Berg" }]) {
      const blob = await buildEkQuotePdf(q, "2027-01-02");
      expect((await PDFDocument.load(await blob.arrayBuffer())).getPageCount()).toBeGreaterThan(0);
    }
  });
});
