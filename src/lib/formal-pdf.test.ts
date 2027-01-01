import { afterEach, describe, expect, it, vi } from "vitest";
import { PDFDocument, PDFPage } from "pdf-lib";
import { createFormalPdf } from "./formal-pdf";

afterEach(() => vi.restoreAllMocks());

describe("formella handlingars sidnumrering", () => {
  it("räknar bara rapportens sidor och lämnar intygets fortsättningssidor onumrerade", async () => {
    const draw = vi.spyOn(PDFPage.prototype, "drawText");
    const pdf = await createFormalPdf("Årsredovisning 2026");
    pdf.h1("Årsredovisning");
    pdf.newPage();
    pdf.h1("Underskrifter");
    pdf.newPage({ numbered: false });
    pdf.h1("Fastställelseintyg");
    pdf.gap(800);
    pdf.p("Intygets fortsättning");
    const bytes = await pdf.save();
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(4);
    expect(draw.mock.calls.map(([text]) => text).filter((text) => text.includes("Sida "))).toEqual([
      "Årsredovisning 2026  ·  Sida 1 (2)", "Årsredovisning 2026  ·  Sida 2 (2)",
    ]);
  });

  it("behåller vanlig sidnumrering för handlingar utan intyg", async () => {
    const draw = vi.spyOn(PDFPage.prototype, "drawText");
    const pdf = await createFormalPdf("Årsstämmoprotokoll");
    pdf.newPage();
    await pdf.save();
    expect(draw.mock.calls.map(([text]) => text)).toEqual([
      "Årsstämmoprotokoll  ·  Sida 1 (2)", "Årsstämmoprotokoll  ·  Sida 2 (2)",
    ]);
  });
});