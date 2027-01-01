import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultAnnualForm } from "./k2-report";
import { createAnnualReportPdf } from "./k2-annual-report-pdf";

const writer = vi.hoisted(() => ({
  width: 480, centered: vi.fn(), gap: vi.fn(), p: vi.fn(), h1: vi.fn(), h2: vi.fn(), keep: vi.fn(), newPage: vi.fn(),
  table: vi.fn(), signature: vi.fn(), save: vi.fn(async () => new Uint8Array([37, 80, 68, 70])),
}));
vi.mock("./formal-pdf", () => ({ createFormalPdf: async () => writer }));

describe("årsredovisningens perioder och balansgrupper", () => {
  beforeEach(() => vi.clearAllMocks());
  it("behåller fastställelseintyget sist men utanför innehåll och sidnumrering", async () => {
    await createAnnualReportPdf(defaultAnnualForm(), { year: "2026", current: {}, previous: null, diff: 0 });
    expect(writer.centered).not.toHaveBeenCalledWith("Fastställelseintyg", 10.5);
    expect(writer.centered).toHaveBeenCalledWith("Underskrifter", 10.5);
    expect(writer.newPage).toHaveBeenLastCalledWith({ numbered: false });
    expect(writer.h1).toHaveBeenLastCalledWith("Fastställelseintyg");
  });
  it("använder samma avrundade årets resultat i resultat, balans och disposition", async () => {
    await createAnnualReportPdf(defaultAnnualForm(), {
      year: "2026", previous: null, diff: 0,
      current: { nettoomsattning: 32000, ovrigaExterna: -44497, oresavrundning: 1,
        balanserat: 0, aktiekapital: 25000, forutbetalda: 971, kassaBank: 18677, ovrigaSkulder: 7144 },
    });
    const rows = writer.table.mock.calls.flatMap(([, rows]) => rows);
    expect(rows).toContainEqual(expect.objectContaining({ cells: ["Öresavrundning", "", "1"] }));
    expect(rows).toContainEqual(expect.objectContaining({ cells: ["ÅRETS RESULTAT", "", "-12 496"] }));
    expect(rows).toContainEqual(expect.objectContaining({ cells: ["Årets resultat", "", "-12 496"] }));
    expect(rows).toContainEqual(expect.objectContaining({ cells: ["Årets resultat", "-12 496"] }));
    expect(rows).toContainEqual(expect.objectContaining({ cells: ["Balanserat resultat", "0"] }));
    expect(rows).toContainEqual(expect.objectContaining({ cells: ["SUMMA EGET KAPITAL OCH SKULDER", "", "19 648"] }));
  });
  it("skriver första årets fulla period samt 730 kr under fordringar med egen bankdelsumma", async () => {
    await createAnnualReportPdf(defaultAnnualForm(), { year: "2026", current: { forutbetalda: 730, kassaBank: 2340 }, previous: null, diff: 0 });
    expect(writer.table.mock.calls.some(([, , header]) => header?.includes("2026-02-19 –\n2026-12-31"))).toBe(true);
    const rows = writer.table.mock.calls.flatMap(([, rows]) => rows);
    expect(rows).toContainEqual(expect.objectContaining({ cells: ["Kortfristiga fordringar"] }));
    expect(rows).toContainEqual(expect.objectContaining({ cells: ["Summa kortfristiga fordringar", "", "730"] }));
    expect(rows).toContainEqual(expect.objectContaining({ cells: ["Summa kassa och bank", "", "2 340"] }));
  });
  it("skriver båda perioderna vid jämförelseår och originalkopieintyg utan suppleant i VD-underskriften", async () => {
    const form = { ...defaultAnnualForm(), noteAfterYear: "Inga", signers: [{ name: "Nicholas", role: "VD och suppleant" }] };
    await createAnnualReportPdf(form, { year: "2027", current: {}, previous: {}, diff: 0 });
    expect(writer.table.mock.calls.some(([, , header]) => header?.includes("2027-01-01 –\n2027-12-31") && header.includes("2026-02-19 –\n2026-12-31"))).toBe(true);
    expect(writer.signature).toHaveBeenCalledWith("Nicholas", "Verkställande direktör");
    expect(writer.p).toHaveBeenCalledWith("Jag intygar även att denna kopia av årsredovisningen överensstämmer med originalet.");
    expect(writer.p).toHaveBeenCalledWith("Inga.");
  });
});