import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultAnnualForm, ledgerYear, parseAnnualForm } from "./k2-report";
import { createAgmMinutesPdf } from "./agm-minutes-pdf";

const writer = vi.hoisted(() => ({
  width: 480, centered: vi.fn(), gap: vi.fn(), p: vi.fn(), h2: vi.fn(), keep: vi.fn(),
  table: vi.fn(), signature: vi.fn(), save: vi.fn(async () => new Uint8Array([37, 80, 68, 70])),
}));
vi.mock("./formal-pdf", () => ({ createFormalPdf: async () => writer }));

describe("årsstämmoprotokollets roll- och jävsuppgifter", () => {
  beforeEach(() => vi.clearAllMocks());

  it("för 2026 års avrundningskrona till årets resultat och samma beslut som årsredovisningen", async () => {
    const accounts = [
      ["1790", 970.67, 0], ["1931", 6339.44, 0], ["1941", 12337.14, 0],
      ["2081", 0, 25000], ["2650", 0, 7143.91], ["3001", 0, 32000],
      ["6540", 44496.66, 0], ["8999", 0, 12496.66], ["2099", 12496.66, 0],
    ] as const;
    const ledger = ledgerYear([{ id: "closed", voucher_date: "2026-12-31" }], accounts.map(([account_number, debit, credit]) => ({ voucher_id: "closed", account_number, debit, credit })), "2026");
    await createAgmMinutesPdf(defaultAnnualForm(), { year: "2026", current: ledger.leaves, previous: null, diff: ledger.diff });
    const rows = writer.table.mock.calls.flatMap(([, rows]) => rows);
    expect(rows).toContainEqual({ cells: ["Balanserat resultat", "0"] });
    expect(rows).toContainEqual({ cells: ["Årets resultat", "-12 496"] });
    expect(rows).toContainEqual({ cells: ["Summa", "-12 496"], bold: true, ruleAbove: true });
    expect(writer.p).toHaveBeenCalledWith("Årets resultat inkluderar öresavrundning med 1 kr enligt årsredovisningen. Avrundningen påverkar inte bokförda belopp.");
    expect(writer.p).toHaveBeenCalledWith(expect.stringContaining("-12 496 kr överförs i ny räkning."));
    expect(ledger.resultRaw).toBeCloseTo(-12496.66);
  });

  it("lägger inte till någon avrundningsupplysning eller extra justering när avrundningen är noll", async () => {
    await createAgmMinutesPdf(defaultAnnualForm(), { year: "2027", current: { nettoomsattning: 1000, balanserat: 500, oresavrundning: 0 }, previous: null, diff: 0 });
    expect(writer.p.mock.calls.some(([text]) => String(text).includes("öresavrundning"))).toBe(false);
    expect(writer.p).toHaveBeenCalledWith(expect.stringContaining("1 500 kr överförs i ny räkning."));
  });

  it("skriver Lovisas justerarrad, rollerna, hela perioden och den egna jävsanteckningen", async () => {
    const form = { ...defaultAnnualForm(), chair: "Nicholas", dischargeAbstentions: "Nicholas avstod från sin ansvarsfrihet. Lovisa avstod från sin." };
    await createAgmMinutesPdf(form, { year: "2026", current: {}, previous: null, diff: 0 });
    expect(writer.p).toHaveBeenCalledWith("Till att justera protokollet valdes Lovisa Helena Maria Svensson.");
    expect(writer.signature).toHaveBeenCalledWith("Lovisa Helena Maria Svensson", "Justerare");
    expect(writer.p).toHaveBeenCalledWith("Stämman beslutade att bevilja styrelseledamoten, styrelsesuppleanten och verkställande direktören ansvarsfrihet för räkenskapsåret 2026-02-19 – 2026-12-31.");
    expect(writer.p).toHaveBeenCalledWith(form.dischargeAbstentions);
    expect(writer.p.mock.calls.some(([text]) => String(text).includes("företräder samtliga aktier"))).toBe(false);
  });

  it("hittar inte på aktieinnehav eller jävsbeslut när uppgifter uttryckligen lämnas tomma", async () => {
    const form = parseAnnualForm({ adjusters: "", dischargeCeo: false, dischargeDeputy: false, dischargeAbstentions: "" });
    await createAgmMinutesPdf(form, { year: "2027", current: {}, previous: null, diff: 0 });
    expect(writer.p).toHaveBeenCalledWith("Uppgift om justerare saknas. Komplettera protokollet före underskrift.");
    expect(writer.p.mock.calls.some(([text]) => String(text).includes("deltog inte"))).toBe(false);
    expect(writer.signature.mock.calls.some(([, role]) => role === "Justerare")).toBe(false);
  });
});