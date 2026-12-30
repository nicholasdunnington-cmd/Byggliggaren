import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultAnnualForm, parseAnnualForm } from "./k2-report";
import { createAgmMinutesPdf } from "./agm-minutes-pdf";

const writer = vi.hoisted(() => ({
  width: 480, centered: vi.fn(), gap: vi.fn(), p: vi.fn(), h2: vi.fn(), keep: vi.fn(),
  table: vi.fn(), signature: vi.fn(), save: vi.fn(async () => new Uint8Array([37, 80, 68, 70])),
}));
vi.mock("./formal-pdf", () => ({ createFormalPdf: async () => writer }));

describe("årsstämmoprotokollets roll- och jävsuppgifter", () => {
  beforeEach(() => vi.clearAllMocks());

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