import { describe, expect, it } from "vitest";
import { EK_VOICE_MAX_SECONDS, afterRot, companyOrgNr, ekStepComplete, housingValues, estimatePrice, voiceUsesLeft, ekJobTab, jobMatchesTab, customerUrl, invoiceBasis, normalizePnr, priceLine, smsLink, smsText } from "./ek-jobs";
import { entreprenadkollPagesAllowed, isEntreprenadkollPath, isEntreprenadkollWorkPath } from "./entreprenadkoll-host";

const fast = (price: number, status: string) => ({ description: "x", price_model: "fast", fixed_price: price, hourly_rate: null, status });
const running = (rate: number | null, status: string) => ({ description: "x", price_model: "lopande", fixed_price: null, hourly_rate: rate, status });

describe("Entreprenadkolls fakturaunderlag", () => {
  it("räknar bara det kunden har godkänt", () => {
    const basis = invoiceBasis(fast(45000, "godkant"), [fast(5000, "godkant"), fast(9000, "skickat"), fast(2000, "utkast")], null, null);
    expect(basis.fixedTotal).toBe(50000);
    expect(basis.total).toBe(50000);
    expect(basis.approved).toHaveLength(2);
  });
  it("löpande räkning: totala timmar gånger timpris plus material", () => {
    const basis = invoiceBasis(running(680, "klart"), [fast(4000, "godkant")], 14, 3450);
    expect(basis.labour).toBe(9520);
    expect(basis.total).toBe(4000 + 9520 + 3450);
  });
  it("gissar ingen summa när timmar saknas eller timpriserna skiljer sig", () => {
    expect(invoiceBasis(running(680, "godkant"), [], null, 100).total).toBeNull();
    expect(invoiceBasis(running(680, "godkant"), [running(750, "godkant")], 10, 0).total).toBeNull();
  });
  it("ett tillägg på löpande räkning utan eget timpris följer avtalets", () => {
    expect(invoiceBasis(running(680, "godkant"), [running(null, "godkant")], 2, 0).labour).toBe(1360);
  });
});

describe("Entreprenadkolls kundlänk och SMS", () => {
  it("bygger länk och sms som telefonen kan öppna", () => {
    const url = customerUrl("https://entreprenadkoll.se/", "abc");
    expect(url).toBe("https://entreprenadkoll.se/a/abc");
    const text = smsText({ kind: "tillagg", firmName: "Bergs Bygg", customerName: "Anna Andersson", url });
    expect(text).toBe("Hej Anna! Bergs Bygg har skickat ett tillägg för jobbet. Läs och godkänn här: https://entreprenadkoll.se/a/abc");
    expect(smsLink("070-123 45 67", "Hej då")).toBe("sms:0701234567?&body=Hej%20d%C3%A5");
  });
  it("skriver pris utan att lova mer än avtalet", () => {
    expect(priceLine(fast(65000, "utkast"))).toBe("Fast pris: 65 000 kr inkl. moms");
    expect(priceLine(running(680, "utkast"))).toContain("680 kr/timme inkl. moms");
  });
  it("godtar bara fullständiga personnummer", () => {
    expect(normalizePnr("19800101-1234")).toBe("19800101-1234");
    expect(normalizePnr("198001011234")).toBe("19800101-1234");
    expect(normalizePnr("800101-1234")).toBeNull();
    expect(normalizePnr("19801301-1234")).toBeNull();
  });
});

describe("Entreprenadkolls sidor hålls skilda från övriga sajter", () => {
  it("öppnas på egen domän och i förhandsvisning, aldrig på andra varumärkens domäner", () => {
    for (const host of ["entreprenadkoll.se", "www.entreprenadkoll.se", "localhost:8080", "id-preview--abc-123.lovable.app"]) expect(entreprenadkollPagesAllowed(host)).toBe(true);
    for (const host of ["byggliggaren.com", "restaurangboken.se", "pizzaregistret.se", "valverick.lovable.app", "id-preview--x.lovable.app.evil.com", null]) expect(entreprenadkollPagesAllowed(host)).toBe(false);
  });
  it("håller arbetssidorna fria från rutor som täcker knapparna, men inte framsidan", () => {
    for (const path of ["/jobb", "/jobb/123", "/logga-in", "/a/abc"]) expect(isEntreprenadkollWorkPath(path)).toBe(true);
    for (const path of ["/", "/entreprenadkoll-utkast", "/projekt", "/checkin/x"]) expect(isEntreprenadkollWorkPath(path)).toBe(false);
  });
  it("känner igen sina egna adresser", () => {
    for (const path of ["/jobb", "/jobb/123", "/logga-in", "/a/abc"]) expect(isEntreprenadkollPath(path)).toBe(true);
    for (const path of ["/", "/projekt", "/login", "/admin", "/jobbet"]) expect(isEntreprenadkollPath(path)).toBe(false);
  });
});


describe("Entreprenadkolls appmeny", () => {
  it("visar bara godkända jobb som pågående, utkast hanteras separat", () => {
    expect(["utkast", "skickat", "godkant", "klart"].filter(status => jobMatchesTab({ status, changeWaiting: false }, "ongoing"))).toEqual(["godkant"]);
  });
  it("visar väntande avtal och tillägg även på godkända eller klara jobb", () => {
    expect(jobMatchesTab({ status: "skickat", changeWaiting: false }, "waiting")).toBe(true);
    expect(jobMatchesTab({ status: "godkant", changeWaiting: true }, "waiting")).toBe(true);
    expect(jobMatchesTab({ status: "klart", changeWaiting: true }, "waiting")).toBe(true);
    expect(jobMatchesTab({ status: "utkast", changeWaiting: false }, "waiting")).toBe(false);
    expect(jobMatchesTab({ status: "godkant", changeWaiting: false }, "waiting")).toBe(false);
  });
  it("visar bara färdigmarkerade jobb under Klara", () => {
    expect(["utkast", "skickat", "godkant", "klart"].filter(status => jobMatchesTab({ status, changeWaiting: false }, "done"))).toEqual(["klart"]);
  });
  it("okända menyval återgår till pågående", () => {
    expect(ekJobTab("waiting")).toBe("waiting");
    expect(ekJobTab("done")).toBe("done");
    expect(ekJobTab("unknown")).toBe("ongoing");
  });
});

describe("Entreprenadkolls nya jobb", () => {
  it("markerar inte överhoppade tomma steg som ifyllda", () => {
    for (const step of [1, 2, 3]) expect(ekStepComplete(step, { name: " ", description: "", priced: false })).toBe(false);
    expect(ekStepComplete(1, { name: "Anna", description: "", priced: false })).toBe(true);
    expect(ekStepComplete(2, { name: "", description: "Måla", priced: false })).toBe(true);
    expect(ekStepComplete(3, { name: "", description: "Måla", priced: true })).toBe(true);
  });
  it("sparar fastighetsbeteckning för hus och enbart lägenhetsuppgifter för lägenhet", () => {
    const input = { housing_type: "villa" as const, property_designation: " Nacka Sicklaön 1:24 ", apartment_no: " 1101 ", brf_org_nr: " 769600-0000 " };
    expect(housingValues(input)).toEqual({ housing_type: "villa", property_designation: "Nacka Sicklaön 1:24", apartment_no: "", brf_org_nr: "" });
    expect(housingValues({ ...input, housing_type: "lagenhet" })).toEqual({ housing_type: "lagenhet", property_designation: "", apartment_no: "1101", brf_org_nr: "769600-0000" });
    expect(housingValues({ housing_type: "lagenhet", property_designation: "", apartment_no: "", brf_org_nr: "" }).apartment_no).toBe("");
  });
  it("sparar bara bolagsnummer, aldrig ett personnummer för enskild firma", () => {
    expect(companyOrgNr("5595731869")).toBe("559573-1869");
    expect(companyOrgNr("559573-1869")).toBe("559573-1869");
    expect(companyOrgNr("121212-1212")).toBe("");
    expect(companyOrgNr("19121212-1212")).toBe("");
    expect(companyOrgNr("")).toBe("");
  });
  it("räknar fast pris från timmar, timpris och material", () => {
    expect(estimatePrice({ hours: 25, rate: 680, material: 3000 })).toEqual({ labour: 17000, material: 3000, total: 20000 });
    expect(estimatePrice({ hours: 25, rate: 680, material: null })?.total).toBe(17000);
    expect(estimatePrice({ hours: null, rate: 680, material: 3000 })).toBeNull();
    expect(afterRot({ labour: 17000, total: 20000 })).toBe(14900);
    expect(afterRot({ labour: 400000, total: 400000 })).toBe(350000);
  });
  it("tillåter högst tre röstinläsningar per jobb och trettio per dag", () => {
    expect(voiceUsesLeft(0, 0)).toBe(3);
    expect(voiceUsesLeft(2, 5)).toBe(1);
    expect(voiceUsesLeft(3, 5)).toBe(0);
    expect(voiceUsesLeft(0, 29)).toBe(1);
    expect(voiceUsesLeft(0, 30)).toBe(0);
    expect(EK_VOICE_MAX_SECONDS).toBe(60);
  });
});
