import { describe, expect, it } from "vitest";
import { summaryAfterRot, summaryDelivery, summaryMessage, summarySections, SUMMARY_NOT_INVOICE, type EkSummaryDoc } from "./ek-customer-summary";
import { invoiceBasis } from "./ek-jobs";

const job = { firm_name: "Bergs Bygg AB", firm_org_nr: "556123-4567", customer_name: "Anna Berg", address: "Storgatan 1, 111 22 Stockholm", description: "Byte av kök", price_model: "fast", fixed_price: 40000, hourly_rate: null, material_price: 10000, status: "klart", approved_at: "2026-12-20T10:00:00Z", rot_eligible: true as boolean | null };
const approved = { description: "Nya golvlister", price_model: "fast", fixed_price: 2000, hourly_rate: null, material_price: 0, status: "godkant", approved_at: "2026-12-21T08:00:00Z" };
const waiting = { description: "Måla taket", price_model: "fast", fixed_price: 5000, hourly_rate: null, status: "skickat", approved_at: null };
const doc = (patch: Partial<typeof job> = {}): EkSummaryDoc => {
  const j = { ...job, ...patch };
  return { job: j, changes: [approved, waiting], basis: invoiceBasis(j, [approved, waiting], null, null), hours: null, when: iso => iso ?? "" };
};
const all = (d: EkSummaryDoc) => summarySections(d).map(s => `${s.title}\n${s.text}`).join("\n");

describe("sammanställning till kunden", () => {
  it("tar bara med det kunden har godkänt och slutsumman", () => {
    const text = all(doc());
    expect(text).toContain("Nya golvlister");
    expect(text).not.toContain("Måla taket");
    expect(text).toContain("Summa inkl. moms: 42 000 kr");
    expect(text).toContain(SUMMARY_NOT_INVOICE);
  });

  it("visar aldrig personnummer, kvitton eller underentreprenörsuppgift", () => {
    const text = all(doc());
    expect(text).not.toMatch(/personnummer|Person 1|Kvitto|Underentreprenör/i);
  });

  it("räknar preliminärt efter ROT bara på arbetet och bara när avtalet anger ROT", () => {
    // Arbete 30 000 + 2 000 = 32 000; 30 % = 9 600; 42 000 − 9 600
    expect(summaryAfterRot(doc())).toBe(32400);
    expect(summaryAfterRot(doc({ rot_eligible: false }))).toBeNull();
    expect(summaryAfterRot(doc({ rot_eligible: null }))).toBeNull();
    expect(all(doc({ rot_eligible: false }))).not.toContain("ROT");
  });

  it("öppnar hantverkarens eget SMS eller mejl, annars kopieras texten", () => {
    const input = { firmName: "Bergs Bygg AB", customerName: "Anna Berg", address: job.address, total: 42000, toPay: 32400, changeCount: 1 };
    const text = summaryMessage(input);
    expect(text).toContain("Hej Anna!");
    expect(text).toContain("Jobbet på Storgatan 1 är klart");
    expect(text).toContain("avtalet och 1 godkänt tillägg");
    expect(text).toContain("Fakturan kommer separat.");
    expect(summaryDelivery({ customer_phone: "070-123 45 67" }, input).href).toMatch(/^sms:0701234567\?&body=/);
    expect(summaryDelivery({ customer_email: "anna@example.se" }, input).href).toMatch(/^mailto:anna@example\.se\?subject=/);
    expect(summaryDelivery({}, input).href).toBeNull();
  });
});
