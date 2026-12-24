import { describe, it } from "node:test";
import assert from "node:assert/strict";

const expect = (actual: unknown) => ({
  toBe: (v: unknown) => assert.equal(actual, v),
  toBeUndefined: () => assert.equal(actual, undefined),
  toBeNull: () => assert.equal(actual, null),
  toContain: (v: string) => assert.ok(String(actual).includes(v)),
  toHaveLength: (n: number) => assert.equal((actual as unknown[]).length, n),
  toBeGreaterThan: (n: number) => assert.ok((actual as number) > n),
  not: { toContain: (v: string) => assert.ok(!String(actual).includes(v)) },
});
import { extractText, scanText, toSitePath } from "./brand-risk.server";
import { MANUAL_PAGES } from "./manual-text.server";

const sev = (site: Parameters<typeof scanText>[0], text: string, rule: string) => scanText(site, text).find((f) => f.rule === rule)?.severity;

describe("brand risk scanner", () => {
  it("scans Entreprenadkoll with its own price and domains", () => {
    expect(sev("entreprenadkoll", "329 kr/mån exkl. moms.", "price")).toBeUndefined();
    expect(sev("entreprenadkoll", "849 kr/mån exkl. moms.", "price")).toBe("yellow");
    expect(toSitePath("entreprenadkoll", "https://entreprenadkoll.eu/blogg")).toBe("/blogg");
    expect(toSitePath("entreprenadkoll", "https://entreprenadkoll.info/blogg")).toBe("/blogg");
    expect(toSitePath("entreprenadkoll", "https://byggliggaren.com/blogg")).toBeNull();
    expect(scanText("entreprenadkoll", "info@entreprenadkoll.se").filter((f) => f.category === "privacy")).toHaveLength(0);
  });
  it("flags competitor names red on Byggliggaren", () => {
    expect(sev("byggliggaren", "Ett alternativ till Infobric för små bygg.", "competitor")).toBe("red");
  });
  it("flags competitor names red on Restaurangboken and Pizzaregistret", () => {
    expect(sev("restaurangboken", "Ett enklare alternativ till Caspeco.", "competitor")).toBe("red");
    expect(sev("pizzaregistret", "Byt från Planday idag.", "competitor")).toBe("red");
  });
  it("flags disparaging language about other providers red", () => {
    expect(sev("restaurangboken", "Andra system är dyra och krångliga.", "disparage")).toBe("red");
    expect(sev("restaurangboken", "Till skillnad från andra leverantörer ingår allt.", "disparage")).toBe("red");
    expect(sev("byggliggaren", "Billigare än konkurrenterna.", "disparage")).toBe("red");
    expect(sev("restaurangboken", "Krångliga leverantörer hör till det förflutna.", "disparage")).toBeUndefined();
    expect(sev("restaurangboken", "Personalen checkar in med QR-kod utan app.", "disparage")).toBeUndefined();
  });
  it("lists integration partners as green", () => {
    expect(sev("byggliggaren", "Exportera timmar till Fortnox.", "partner")).toBe("green");
  });
  it("flags ID06 used as selling point red", () => {
    expect(sev("byggliggaren", "Slipp ID06-kort på bygget.", "id06-marketing")).toBe("red");
  });
  it("treats a factual ID06 mention as green on Byggliggaren", () => {
    expect(sev("byggliggaren", "ID06 är ett system för identifiering i byggbranschen.", "id06-neutral")).toBe("green");
  });
  it("flags any ID06 mention red on the pizza site", () => {
    expect(sev("pizzaregistret", "ID06 är ett system för byggbranschen.", "id06-wrong-site")).toBe("red");
  });
  it("flags claimed Skatteverket approval red", () => {
    expect(sev("byggliggaren", "Byggliggaren är godkänd av Skatteverket.", "skv-approved")).toBe("red");
  });
  it("downgrades a negated approval statement to yellow", () => {
    expect(sev("byggliggaren", "Systemet är inte godkänd av Skatteverket eftersom de inte godkänner system.", "skv-approved")).toBe("yellow");
  });
  it("flags claimed Arbetsmiljöverket approval red", () => {
    expect(sev("byggliggaren", "Tjänsten är godkänd av Arbetsmiljöverket.", "amv-approved")).toBe("red");
  });
  it("flags promises about inspection outcomes red", () => {
    expect(sev("byggliggaren", "Ha ryggen fri vid inspektion från Arbetsmiljöverket.", "inspection-promise")).toBe("red");
    expect(sev("byggliggaren", "Ni klarar inspektionen från Arbetsmiljöverket.", "inspection-promise")).toBe("red");
  });
  it("accepts factual wording about inspection evidence", () => {
    expect(sev("byggliggaren", "Ha ett ordnat underlag att visa vid en inspektion från Arbetsmiljöverket.", "inspection-promise")).toBeUndefined();
    expect(sev("byggliggaren", "Ha ett ordnat underlag att visa vid en inspektion från Arbetsmiljöverket.", "amv-approved")).toBeUndefined();
  });
  it("flags the repealed AFS 1999:3 red", () => {
    expect(sev("byggliggaren", "Enligt AFS 1999:3 ska planen finnas.", "old-afs")).toBe("red");
    expect(sev("byggliggaren", "Enligt AFS 2023:3 ska planen finnas.", "old-afs")).toBeUndefined();
  });
  it("flags the outdated 240 400 kr threshold red", () => {
    expect(sev("byggliggaren", "Gränsen är 240 400 kr.", "old-amount")).toBe("red");
  });
  it("flags a price other than 299 kr/mån on Byggliggaren", () => {
    expect(sev("byggliggaren", "Endast 349 kr/mån.", "price")).toBe("yellow");
    expect(sev("byggliggaren", "Endast 299 kr/mån.", "price")).toBeUndefined();
  });
  it("accepts 849 kr/mån on Restaurangboken", () => {
    expect(sev("restaurangboken", "Pris 849 kr/mån exkl. moms.", "price")).toBeUndefined();
  });
  it("ignores script content and reads title and description", () => {
    const text = extractText('<html><head><title>Titel Fortnox</title><meta name="description" content="Beskrivning"></head><body><script>infobric</script><p>Hej</p></body></html>');
    expect(text).toContain("Fortnox");
    expect(text).toContain("Beskrivning");
    expect(text.toLowerCase()).not.toContain("infobric");
  });
  it("only accepts paths on the scanned site", () => {
    expect(toSitePath("byggliggaren", "https://www.byggliggaren.com/krav")).toBe("/krav");
    expect(toSitePath("byggliggaren", "https://example.com/krav")).toBeNull();
  });
});

describe("personal data exposure", () => {
  const index = { names: new Set(["kalle karlsson"]), companies: new Set(["kundbolaget bygg ab"]), emails: new Set(["kalle@gmail.com"]), phones: new Set(["0701112233"]), orgNrs: new Set(["5566778899"]), maxWords: 3 };
  it("flags a valid personnummer red", () => {
    expect(sev("byggliggaren", "Personnummer 19811218-9876 visas.", "pnr")).toBe("red");
  });
  it("treats a masked personnummer as green", () => {
    expect(sev("byggliggaren", "Exempel 19850412-•••• i fältet.", "pnr-masked")).toBe("green");
  });
  it("ignores our own organisation number", () => {
    expect(scanText("byggliggaren", "Valverick AB 559573-1869").filter((f) => f.category === "privacy")).toHaveLength(0);
  });
  it("ignores our own email addresses", () => {
    expect(scanText("byggliggaren", "Mejla info@byggliggaren.com").filter((f) => f.category === "privacy")).toHaveLength(0);
  });
  it("flags a registered user's email, phone and name red", () => {
    const f = scanText("byggliggaren", "Kontakt Kalle Karlsson, kalle@gmail.com, 070-111 22 33.", index);
    expect(f.find((x) => x.rule === "name-user")?.severity).toBe("red");
    expect(f.find((x) => x.rule === "email-user")?.severity).toBe("red");
    expect(f.find((x) => x.rule === "phone-user")?.severity).toBe("red");
  });
  it("flags a registered customer's company name red", () => {
    expect(scanText("byggliggaren", "Referens: Kundbolaget Bygg AB.", index).find((x) => x.rule === "company-customer")?.severity).toBe("red");
  });
  it("marks obvious example phone numbers green", () => {
    expect(sev("byggliggaren", "Ring 070-123 45 67.", "phone-demo")).toBe("green");
  });
  it("scans the user manual text", () => {
    expect(MANUAL_PAGES.length).toBeGreaterThan(5);
  });
});

describe("negations and context", () => {
  it("treats 'Skatteverket godkänner inte' as a correct disclaimer", () => {
    expect(sev("byggliggaren", "Skatteverket godkänner inte enskilda leverantörer.", "skv-approved")).toBe("green");
  });
  it("flags 'ingen ID06-bricka' as a selling point", () => {
    expect(sev("byggliggaren", "QR-incheckning, ingen ID06-bricka och ingen bindningstid.", "id06-marketing")).toBe("red");
  });
  it("only flags identity verification red when it is about our service", () => {
    expect(sev("byggliggaren", "Skanningen kontrollerar identiteten automatiskt.", "id-verification")).toBe("red");
    expect(sev("byggliggaren", "Myndighetens kontrollanter kontrollerar identiteten på bygget.", "id-verification")).toBe("yellow");
  });
  it("does not treat the generic term e-liggare as a competitor", () => {
    expect(sev("byggliggaren", "En e-liggare är en elektronisk personalliggare.", "competitor")).toBeUndefined();
  });
});
