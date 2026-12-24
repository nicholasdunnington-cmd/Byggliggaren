import { describe, expect, it } from "vitest";
import { rotEstimate, rotHourlyRate, EK_DEFAULT_MARKUP, EK_MARKUP_CHOICES, EK_VOICE_MAX_SECONDS, exVat, withJobTerms, afterRot, companyOrgNr, ekStepComplete, housingValues, housingLines, timeLine, timeframeValid, ekDefaultTab, estimatePrice, voiceUsesLeft, ekJobTab, jobMatchesTab, customerUrl, invoiceBasis, normalizePnr, formatPnrInput, pnrLooksWrong, rotNotice, rotPriceNote, priceLine, priceHeadline, priceDetail, ekShortTime, jobActivity, smsLink, smsText, invoiceStage, jobChip } from "./ek-jobs";
import { ownPhotoPaths } from "./ek-photos";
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
  const now = new Date("2026-12-21T12:00:00Z");
  it("godtar personnummer med tio eller tolv siffror, med eller utan bindestreck", () => {
    expect(normalizePnr("19811218-9876", now)).toBe("19811218-9876");
    expect(normalizePnr("198112189876", now)).toBe("19811218-9876");
    expect(normalizePnr("811218-9876", now)).toBe("19811218-9876");
    expect(normalizePnr("8112189876", now)).toBe("19811218-9876");
  });
  it("stoppar fel kontrollsiffra, datum som inte finns och för få siffror", () => {
    expect(normalizePnr("19811218-9875", now)).toBeNull();
    expect(normalizePnr("19811318-9876", now)).toBeNull();
    expect(normalizePnr("19810231-9876", now)).toBeNull();
    expect(normalizePnr("1981121898", now)).toBeNull();
  });
  it("lägger till bindestrecket medan kunden skriver siffror", () => {
    expect(formatPnrInput("19811218")).toBe("19811218");
    expect(formatPnrInput("198112189")).toBe("19811218-9");
    expect(formatPnrInput("198112189876123")).toBe("19811218-9876");
    expect(formatPnrInput("8112189876")).toBe("811218-9876");
  });
  it("varnar först när numret är färdigskrivet", () => {
    expect(pnrLooksWrong("19811218-98", now)).toBe(false);
    expect(pnrLooksWrong("19811218-9875", now)).toBe(true);
    expect(pnrLooksWrong("19811218-9876", now)).toBe(false);
  });
  it("skriver förbehållet om Skatteverket bara när jobbet ger ROT", () => {
    expect(rotNotice(true).join(" ")).toContain("Om Skatteverket helt eller delvis inte betalar ut beloppet ska beställaren betala motsvarande belopp till hantverkaren.");
    expect(rotNotice(false).join(" ")).toContain("inte ger rätt till ROT-avdrag");
    expect(rotNotice(null)).toEqual([]);
    expect(rotPriceNote(false)).toBe("");
    expect(rotPriceNote(null)).toBe("Priset anges utan eventuellt ROT-avdrag.");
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
    const input = { housing_type: "villa" as const, property_designation: " Nacka Sicklaön 1:24 ", apartment_no: " 1101 ", brf_org_nr: " 769600-0000 ", brf_name: " Brf Valfisken 2 " };
    expect(housingValues(input)).toEqual({ housing_type: "villa", property_designation: "Nacka Sicklaön 1:24", apartment_no: "", brf_org_nr: "", brf_name: "" });
    expect(housingValues({ ...input, housing_type: "lagenhet" })).toEqual({ housing_type: "lagenhet", property_designation: "", apartment_no: "1101", brf_org_nr: "769600-0000", brf_name: "Brf Valfisken 2" });
    expect(housingValues({ housing_type: "lagenhet", property_designation: "", apartment_no: "", brf_org_nr: "", brf_name: "" }).apartment_no).toBe("");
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

describe("Entreprenadkolls material och materialpåslag", () => {
  it("erbjuder 0, 10, 12 och 15 procent med 12 procent förvalt", () => {
    expect([...EK_MARKUP_CHOICES]).toEqual([0, 10, 12, 15]);
    expect(EK_DEFAULT_MARKUP).toBe(12);
  });
  it("skriver påslaget och vad det avser i avtalet vid löpande räkning", () => {
    const line = priceLine({ ...running(680, "utkast"), material_markup_pct: 12 });
    expect(line).toContain("680 kr/timme inkl. moms");
    expect(line).toContain("redovisad inköpskostnad inkl. moms med ett materialpåslag om 12 %");
    expect(line).toContain("inköp, beställning, hantering, transporter och administration");
    expect(priceLine({ ...running(680, "utkast"), material_markup_pct: 0 })).toContain("utan påslag");
  });
  it("ändrar inte ordalydelsen i avtal som godkändes innan påslaget fanns", () => {
    expect(priceLine(running(680, "godkant"))).toBe("Löpande räkning: 680 kr/timme inkl. moms. Material till självkostnad enligt inköpsunderlag.");
  });
  it("fast pris visar arbete och material var för sig, utan något påslag", () => {
    const line = priceLine({ ...fast(20000, "utkast"), material_price: 3000 });
    expect(line).toBe("Fast pris: 20 000 kr inkl. moms, varav arbete 17 000 kr och material 3 000 kr");
    expect(line).not.toContain("%");
  });
  it("lägger det avtalade påslaget på materialets inköpskostnad i underlaget", () => {
    const basis = invoiceBasis({ ...running(680, "klart"), material_markup_pct: 12 }, [], 14, 3450);
    expect(basis.material).toBe(3450);
    expect(basis.materialMarkup).toBe(414);
    expect(basis.total).toBe(9520 + 3450 + 414);
  });
  it("ett tillägg utan eget påslag följer avtalets, och olika påslag summeras inte", () => {
    const job = { ...running(680, "godkant"), material_markup_pct: 12 };
    expect(withJobTerms(running(null, "godkant"), job)).toMatchObject({ hourly_rate: 680, material_markup_pct: 12 });
    expect(invoiceBasis(job, [running(null, "godkant")], 10, 1000).materialMarkup).toBe(120);
    const mixed = invoiceBasis(job, [{ ...running(680, "godkant"), material_markup_pct: 15 }], 10, 1000);
    expect(mixed.materialMarkup).toBeNull();
    expect(mixed.total).toBeNull();
  });
  it("håller materialet i fasta priser utanför arbetet som ROT räknas på", () => {
    const basis = invoiceBasis({ ...fast(20000, "godkant"), material_price: 3000 }, [], null, null);
    expect(basis.fixedMaterial).toBe(3000);
    expect(afterRot({ labour: basis.fixedTotal - basis.fixedMaterial, total: basis.fixedTotal })).toBe(14900);
  });
  it("räknar om pris inkl. moms till exkl. moms", () => {
    expect(exVat(680)).toBe(544);
    expect(exVat(20000)).toBe(16000);
  });
});

describe("Entreprenadkolls tidsram, förening och jobblista", () => {
  it("tidsramen är frivillig och nämner bara ifyllda dagar", () => {
    expect(timeLine({ start_date: null, end_date: null })).toBe("");
    expect(timeLine({})).toBe("");
    expect(timeLine({ start_date: "2027-01-12", end_date: null })).toBe("Arbetet påbörjas 12 jan. 2027.");
    expect(timeLine({ start_date: null, end_date: "2027-01-23" })).toBe("Arbetet ska vara klart senast 23 jan. 2027.");
    expect(timeLine({ start_date: "2027-01-12", end_date: "2027-01-23" })).toBe("Arbetet påbörjas 12 jan. 2027 och ska vara klart senast 23 jan. 2027.");
    expect(timeLine({ start_date: "i morgon", end_date: "" })).toBe("");
  });
  it("klart senast får inte ligga före starten", () => {
    expect(timeframeValid("2027-01-12", "2027-01-11")).toBe(false);
    expect(timeframeValid("2027-01-12", "2027-01-12")).toBe(true);
    expect(timeframeValid("", "2027-01-12")).toBe(true);
    expect(timeframeValid("2027-01-12", null)).toBe(true);
  });
  it("avtalet visar föreningens namn med org.nr, eller det som finns", () => {
    const flat = { housing_type: "lagenhet" as const, property_designation: "", apartment_no: "1101", brf_org_nr: "769600-0000", brf_name: "Brf Valfisken 2" };
    expect(housingLines(flat)).toEqual(["Lägenhetsnummer: 1101", "Förening: Brf Valfisken 2 (org.nr 769600-0000)"]);
    expect(housingLines({ ...flat, brf_org_nr: "" })).toEqual(["Lägenhetsnummer: 1101", "Förening: Brf Valfisken 2"]);
    expect(housingLines({ ...flat, apartment_no: "", brf_name: "" })).toEqual(["Föreningens org.nr: 769600-0000"]);
    expect(housingLines({ housing_type: "villa", property_designation: "Nacka Sicklaön 1:24" })).toEqual(["Fastighetsbeteckning: Nacka Sicklaön 1:24"]);
    expect(housingLines({ housing_type: "villa" })).toEqual([]);
  });
  it("jobblistan öppnas där det finns något att göra", () => {
    const job = (status: string, changeWaiting = false) => ({ status, changeWaiting });
    expect(ekDefaultTab([])).toBe("ongoing");
    expect(ekDefaultTab([job("utkast")])).toBe("waiting");
    expect(ekDefaultTab([job("skickat"), job("klart")])).toBe("waiting");
    expect(ekDefaultTab([job("skickat"), job("godkant")])).toBe("ongoing");
    expect(ekDefaultTab([job("klart")])).toBe("done");
    expect(ekDefaultTab([job("klart", true)])).toBe("waiting");
  });
  it("jobbkortet visar belopp och när jobbet sparades, skickades eller godkändes", () => {
    const now = new Date("2026-12-21T19:00:00Z");
    expect(priceHeadline({ price_model: "fast", fixed_price: 65000, hourly_rate: null })).toBe("65 000 kr");
    expect(priceHeadline({ price_model: "lopande", fixed_price: null, hourly_rate: 750 })).toBe("Löpande räkning");
    expect(priceDetail({ price_model: "fast", fixed_price: 65000, hourly_rate: null, material_price: 15000 })).toBe("Fast pris inkl. moms, varav arbete 50 000 kr och material 15 000 kr");
    expect(ekShortTime("2026-12-21T18:56:00Z", now)).toBe("idag kl. 19:56");
    expect(ekShortTime("2026-12-20T18:40:00Z", now)).toBe("20 dec. kl. 19:40");
    expect(ekShortTime("2025-12-20T18:40:00Z", now)).toBe("20 dec. 2025 kl. 19:40");
    expect(jobActivity({ status: "skickat", sent_at: "2026-12-20T18:40:00Z" }, now)).toBe("Skickat 20 dec. kl. 19:40");
    expect(jobActivity({ status: "utkast", updated_at: "2026-12-21T18:56:00Z" }, now)).toBe("Sparat idag kl. 19:56");
    expect(jobActivity({ status: "klart", approved_at: "2026-12-19T09:05:00Z" }, now)).toBe("Godkänt 19 dec. kl. 10:05");
    expect(jobActivity({ status: "skickat", sent_at: null }, now)).toBe("");
  });
});

describe("Entreprenadkolls markering Fakturerat och Betalt", () => {
  const at = "2026-12-20T10:00:00Z";
  it("gäller bara jobb som är klara för fakturering", () => {
    expect(invoiceStage({ status: "godkant", invoiced_at: at, paid_at: at })).toBeNull();
    expect(invoiceStage({ status: "klart" })).toBe("fakturera");
    expect(invoiceStage({ status: "klart", invoiced_at: at })).toBe("fakturerat");
    expect(invoiceStage({ status: "klart", invoiced_at: at, paid_at: at })).toBe("betalt");
  });
  it("visar Fakturerat och Betalt på jobbet och i listan", () => {
    expect(jobChip({ status: "klart" }).label).toBe("Klart för fakturering");
    expect(jobChip({ status: "klart", invoiced_at: at }).label).toBe("Fakturerat");
    expect(jobChip({ status: "klart", invoiced_at: at, paid_at: at })).toEqual({ status: "betalt", label: "Betalt" });
    expect(jobActivity({ status: "klart", approved_at: at, invoiced_at: at, paid_at: "2026-12-21T09:30:00Z" }, new Date("2026-12-22T12:00:00Z"))).toMatch(/^Betalt 21 dec/);
  });
});

describe("Entreprenadkolls foton", () => {
  const folder = "owner-1/job-1/ata/";
  it("visar bara filer i jobbets egen mapp för kunden", () => {
    expect(ownPhotoPaths([`${folder}a1.jpg`, "owner-2/job-9/ata/b.jpg", `${folder}../../x.jpg`, "owner-1/job-1/jobb/c.jpg", 7], "owner-1", "job-1", "ata")).toEqual([`${folder}a1.jpg`]);
    expect(ownPhotoPaths(null, "owner-1", "job-1", "ata")).toEqual([]);
  });
  it("högst fyra foton per tillägg och tolv per jobb", () => {
    const many = (kind: string) => Array.from({ length: 20 }, (_, i) => `owner-1/job-1/${kind}/p${i}.jpg`);
    expect(ownPhotoPaths(many("ata"), "owner-1", "job-1", "ata")).toHaveLength(4);
    expect(ownPhotoPaths(many("jobb"), "owner-1", "job-1", "jobb")).toHaveLength(12);
  });
  describe("kundens pris efter ROT", () => {
    const fast = { price_model: "fast", fixed_price: 45000, hourly_rate: null, material_price: 10000 };
    it("visar vad kunden betalar efter ROT när jobbet ger ROT: 30 % av arbetet, aldrig på material", () => {
      expect(rotEstimate({ ...fast, rot_eligible: true })).toEqual({ labour: 35000, material: 10000, total: 45000, deduction: 10500, toPay: 34500 });
    });
    it("håller avdraget inom 50 000 kr", () => {
      expect(rotEstimate({ ...fast, fixed_price: 400000, material_price: 0, rot_eligible: true })?.toPay).toBe(350000);
    });
    it("visar inget belopp efter ROT utan ROT, på äldre avtal eller på tillägg", () => {
      expect(rotEstimate({ ...fast, rot_eligible: false })).toBeNull();
      expect(rotEstimate({ ...fast, rot_eligible: null })).toBeNull();
      expect(rotEstimate({ ...fast, rot_eligible: true, kind: "tillagg" })).toBeNull();
      expect(rotEstimate({ ...fast, material_price: 45000, rot_eligible: true })).toBeNull();
    });
    it("visar timpriset efter ROT på löpande räkning", () => {
      const running = { price_model: "lopande", fixed_price: null, hourly_rate: 680 };
      expect(rotHourlyRate({ ...running, rot_eligible: true })).toBe(476);
      expect(rotHourlyRate({ ...running, rot_eligible: false })).toBeNull();
      expect(rotEstimate({ ...running, rot_eligible: true })).toBeNull();
    });
  });
});
