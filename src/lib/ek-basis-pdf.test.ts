import { describe, expect, it } from "vitest";
import { basisLabour, basisSections, rotSubcontractorLine, buildEkBasisPdf, type EkBasisDoc } from "./ek-basis-pdf";
import { invoiceBasis } from "./ek-jobs";

const job = { firm_name: "Bergs Bygg AB", firm_org_nr: "556123-4567", customer_name: "Anna Berg", address: "Storgatan 1", housing_type: "villa" as const, property_designation: "Nacka Sicklaön 1:24", description: "Byte av kök", price_model: "lopande", fixed_price: null, hourly_rate: 680, material_markup_pct: 12, status: "godkant", approved_at: "2026-12-20T10:00:00Z" };
const approvedChange = { description: "Nya golvlister", price_model: "fast", fixed_price: 1800, hourly_rate: null, material_price: 600, status: "godkant", approved_at: "2026-12-21T08:00:00Z" };
const waitingChange = { description: "Måla taket", price_model: "fast", fixed_price: 5000, hourly_rate: null, status: "skickat", approved_at: null };
const rot = { housing_type: "villa", property_designation: "Nacka Sicklaön 1:24", brf_org_nr: "", apartment_no: "", person1_pnr: "19800101-1234", person2_pnr: null, share1: 100 };
const doc = (patch: Partial<EkBasisDoc> = {}): EkBasisDoc => {
  const changes = [approvedChange, waitingChange];
  return { job, changes, basis: invoiceBasis(job, changes, 10, 1000), hours: 10, rot, showPnr: false, receiptCount: 0, when: iso => iso ?? "", ...patch };
};
const text = (d: EkBasisDoc, title: string) => basisSections(d).find(s => s.title === title)?.text ?? "";

describe("fakturaunderlagets PDF", () => {
  it("tar bara med det kunden har godkänt, med tidpunkt", () => {
    const approved = text(doc(), "Godkänt av kunden");
    expect(approved).toContain("Avtal, godkänt 2026-12-20T10:00:00Z");
    expect(approved).toContain("Tillägg 1, godkänt 2026-12-21T08:00:00Z");
    expect(approved).toContain("Nya golvlister");
    expect(approved).not.toContain("Måla taket");
  });

  it("räknar timmar, material med avtalat påslag och summa", () => {
    const d = doc();
    expect(text(d, "Utfört arbete och material")).toContain("Arbetade timmar: 10 × 680 kr = 6 800 kr");
    expect(text(d, "Utfört arbete och material")).toContain("Materialpåslag 12 %: 120 kr");
    // 6 800 arbete + 1 000 material + 120 påslag + 1 800 fast pris
    expect(text(d, "Summa")).toContain("Summa inkl. moms: 9 720 kr");
  });

  it("arbetet som ROT kan gälla är utan material och påslag", () => {
    // 6 800 på löpande räkning + 1 200 arbete i det fasta tillägget
    expect(basisLabour(doc().basis)).toBe(8000);
    expect(basisLabour(invoiceBasis(job, [], null, null))).toBeNull();
  });

  it("döljer personnumrets sista siffror tills hantverkaren ber om dem", () => {
    expect(text(doc(), "ROT-avdrag")).toContain("19800101-••••");
    expect(text(doc(), "ROT-avdrag")).not.toContain("1234");
    expect(text(doc({ showPnr: true }), "ROT-avdrag")).toContain("19800101-1234");
    expect(text(doc({ rot: null }), "ROT-avdrag")).toBe("Kunden har inte lämnat några ROT-uppgifter.");
    expect(text(doc({ job: { ...job, rot_eligible: false } }), "ROT-avdrag")).toBe("Jobbet är angett utan ROT-avdrag i avtalet.");
  });

  it("blir en PDF", async () => {
    const blob = await buildEkBasisPdf(doc({ showPnr: true }), []);
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBeGreaterThan(1000);
  });
});

describe("uppgift om underentreprenör och bemanning inför ROT", () => {
  it("tar med ett uttryckligt Ja i ROT-underlaget", () => {
    expect(text(doc({ job: { ...job, rot_subcontractor_used: true } }), "Uppgift inför ROT-ansökan")).toContain("anlitat: Ja.");
  });
  it("tar med ett uttryckligt Nej i ROT-underlaget", () => {
    expect(text(doc({ job: { ...job, rot_subcontractor_used: false } }), "Uppgift inför ROT-ansökan")).toContain("anlitat: Nej.");
  });
  it("räknar aldrig obesvarade gamla eller nya jobb som Nej", () => {
    expect(rotSubcontractorLine(null)).toContain("ej angivet");
    expect(rotSubcontractorLine(undefined)).toContain("ej angivet");
  });
  it("tar inte med ROT-ansökningsuppgiften på jobb utan ROT", () => {
    expect(basisSections(doc({ job: { ...job, rot_eligible: false, rot_subcontractor_used: true } })).some(s => s.title === "Uppgift inför ROT-ansökan")).toBe(false);
  });
});
