import { describe, expect, it } from "vitest";
import {
  annualEventsText, annualReportMissing, annualSignerRole, certIntroSubject, currentAssetGroups, defaultAnnualForm, dischargeDecisionText, equityChanges, fiscalYearPeriod, formatKr, k2Totals, ledgerYear, minutesMissing,
  defaultClosingYear, parseAnnualForm, resolveCertSigners, resultClosingLines, suggestedTax, taxClosingLines, vatSettlementLines,
} from "./k2-report";

const vouchers = [
  { id: "a", voucher_date: "2026-01-10" },
  { id: "b", voucher_date: "2026-03-05" },
  { id: "c", voucher_date: "2026-06-20" },
];

describe("Årsredovisningens rättelser", () => {
  it("räknar 730 kr förutbetalt i kortfristiga fordringar, inte i bankgruppen", () => {
    expect(currentAssetGroups({ forutbetalda: 730, kundfordringar: 100, ovrigaFordringar: 20, kassaBank: 5000, lager: 900, placeringar: 800 })).toEqual({ receivables: 850, cash: 5000 });
    expect(currentAssetGroups({ forutbetalda: 730 })).toEqual({ receivables: 730, cash: 0 });
  });
  it("låter VD underteckna som VD även om suppleant står i sparad befattning", () => {
    expect(annualSignerRole("Verkställande direktör och suppleant")).toBe("Verkställande direktör");
    expect(annualSignerRole("VD och styrelsesuppleant")).toBe("Verkställande direktör");
    expect(annualSignerRole("Styrelseledamot")).toBe("Styrelseledamot");
    expect(annualSignerRole("Styrelseledamot (ersättare för ordinarie ledamot)")).toBe("Styrelseledamot (ersättare för ordinarie ledamot)");
    const saved = parseAnnualForm({ signers: [{ name: "Nicholas", role: "VD och suppleant" }], certSigners: [{ name: "Nicholas", role: "VD och suppleant" }] });
    expect(saved.signers[0]?.role).toBe("Verkställande direktör");
    expect(resolveCertSigners(saved)[0]?.role).toBe("Verkställande direktör");
  });
});
const line = (voucher_id: string, account_number: string, debit: number, credit: number) => ({ voucher_id, account_number, debit, credit });
const lines = [
  line("a", "1931", 25000, 0), line("a", "2081", 0, 25000),
  line("b", "1931", 12500, 0), line("b", "3001", 0, 10000), line("b", "2611", 0, 2500),
  line("c", "6540", 4000.4, 0), line("c", "2641", 1000.1, 0), line("c", "1931", 0, 5000.5),
];

describe("K2-siffror ur huvudboken", () => {
  it("lägger första årets avrundningskrona på årets resultat utan att ändra bokförda ören", () => {
    const v = [{ id: "closed", voucher_date: "2026-12-31" }];
    const l = [
      line("closed", "1790", 970.67, 0), line("closed", "1931", 6339.44, 0),
      line("closed", "1941", 12337.14, 0), line("closed", "2081", 0, 25000),
      line("closed", "2650", 0, 7143.91), line("closed", "3001", 0, 32000),
      line("closed", "6540", 44496.66, 0), line("closed", "8999", 0, 12496.66),
      line("closed", "2099", 12496.66, 0),
    ];
    const year = ledgerYear(v, l, "2026");
    expect(year.leaves["balanserat"]).toBe(0);
    expect(year.leaves["oresavrundning"]).toBe(1);
    expect(k2Totals(year.leaves).aretsResultat).toBe(-12496);
    expect(k2Totals(year.leaves).tillgangar).toBe(19648);
    expect(k2Totals(year.leaves).egetKapitalOchSkulder).toBe(19648);
    expect(year.resultRaw).toBeCloseTo(-12496.66);
    expect(year.bookedResult).toBeCloseTo(-12496.66);
    expect(equityChanges(year.leaves, null).at(-1)).toMatchObject({ balanserat: 0, arets: -12496 });
    const broken = ledgerYear(v, [...l, line("closed", "6540", 1, 0)], "2026");
    expect(broken.diff).toBeCloseTo(1);
    expect(broken.leaves["oresavrundning"]).toBeUndefined();
  });

  it("förväljer 2026 vid årsskiftet även om 2027 redan har ett verifikat", () => {
    expect(defaultClosingYear([...vouchers, { id: "new", voucher_date: "2027-01-01" }], 2027)).toBe("2026");
    expect(defaultClosingYear([{ id: "new", voucher_date: "2027-01-01" }], 2027)).toBe("2027");
    expect(defaultClosingYear([], 2027)).toBe("2026");
  });

  it("förväljer 2027 när 2026 är arkiverat, även utan nya verifikat", () => {
    expect(defaultClosingYear(vouchers, 2027, [2026])).toBe("2027");
    expect(defaultClosingYear([...vouchers, { id: "new", voucher_date: "2027-01-01" }], 2027, [2026])).toBe("2027");
    expect(defaultClosingYear([], 2027, [2026])).toBe("2027");
  });

  it("behåller ett oarkiverat avslutat år och hoppar över samtliga arkiverade år", () => {
    expect(defaultClosingYear(vouchers, 2028, [2025, 2027])).toBe("2026");
    expect(defaultClosingYear(vouchers, 2028, [2026, 2027])).toBe("2028");
  });

  it("ger resultat och en balansräkning som går ihop utan bokslutsverifikat", () => {
    const year = ledgerYear(vouchers, lines, "2026");
    const totals = k2Totals(year.leaves);
    expect(year.leaves["nettoomsattning"]).toBe(10000);
    expect(year.leaves["ovrigaExterna"]).toBe(-4000);
    expect(totals.aretsResultat).toBe(6000);
    expect(year.leaves["aktiekapital"]).toBe(25000);
    expect(totals.tillgangar).toBe(totals.egetKapitalOchSkulder);
    expect(Math.abs(year.diff)).toBeLessThan(0.005);
  });

  it("visar samma årets resultat när resultatet förts om till 2099", () => {
    const closed = [...lines, line("z", "8999", 5999.6, 0), line("z", "2099", 0, 5999.6)];
    const year = ledgerYear([...vouchers, { id: "z", voucher_date: "2026-12-31", voucher_type: "bokslut" }], closed, "2026");
    const totals = k2Totals(year.leaves);
    expect(totals.aretsResultat).toBe(6000);
    expect(year.leaves["balanserat"]).toBe(0);
    expect(totals.tillgangar).toBe(totals.egetKapitalOchSkulder);
    expect(year.bookedResult).toBeCloseTo(5999.6);
  });

  it("för fjolårets resultat till balanserat resultat nästa år", () => {
    const next = ledgerYear([...vouchers, { id: "d", voucher_date: "2027-02-01" }], [...lines, line("d", "1931", 100, 0), line("d", "3001", 0, 100)], "2027");
    expect(k2Totals(next.leaves).aretsResultat).toBe(100);
    expect(next.leaves["balanserat"]).toBe(6000);
    const rows = equityChanges(next.leaves, ledgerYear(vouchers, lines, "2026").leaves);
    expect(rows.map((r) => r.label)).toEqual(["Belopp vid årets ingång", "Disposition enligt årsstämmobeslut", "Årets resultat", "Belopp vid årets utgång"]);
    expect(rows[1]).toMatchObject({ balanserat: 6000, arets: -6000 });
  });

  it("flaggar en huvudbok som inte balanserar", () => {
    const year = ledgerYear(vouchers, [...lines, line("c", "6540", 50, 0)], "2026");
    expect(year.diff).toBeCloseTo(50);
    expect(annualReportMissing(defaultAnnualForm(), { year: "2026", current: year.leaves, previous: null, diff: year.diff }))
      .toContain("Balansräkningen balanserar inte – kontrollera verifikaten");
  });
});

describe("moms- och bokslutsverifikat", () => {
  it("för om periodens moms till 2650", () => {
    expect(vatSettlementLines(new Map([["2611", -2500], ["2641", 1000.1], ["3001", -10000]]))).toEqual([
      { account_number: "2611", debit: "2500.00", credit: "" },
      { account_number: "2641", debit: "", credit: "1000.10" },
      { account_number: "2650", debit: "", credit: "1499.90" },
    ]);
  });

  it("ger inget verifikat när perioden redan är omförd", () => {
    expect(vatSettlementLines(new Map([["2611", 0], ["2650", -1499.9]]))).toEqual([]);
  });

  it("föreslår 20,6 % skatt enbart på vinst", () => {
    expect(suggestedTax(6000)).toBe(1236);
    expect(suggestedTax(-500)).toBe(0);
    expect(taxClosingLines(6000)).toEqual([
      { account_number: "8910", debit: "1236.00", credit: "" },
      { account_number: "2510", debit: "", credit: "1236.00" },
    ]);
  });

  it("bokar vinst och förlust åt rätt håll mot 2099", () => {
    expect(resultClosingLines(4763.6)[0]).toEqual({ account_number: "8999", debit: "4763.60", credit: "" });
    expect(resultClosingLines(-300)[0]).toEqual({ account_number: "2099", debit: "300.00", credit: "" });
    expect(resultClosingLines(0)).toEqual([]);
  });
});

describe("uppgifter till årsredovisning och protokoll", () => {
  it("förifyller Lovisa som ledamot och justerare samt Nicholas som VD och suppleant", () => {
    const form = defaultAnnualForm();
    expect(form.board).toBe("Lovisa Helena Maria Svensson");
    expect(form.adjusters).toBe(form.board);
    expect(form.ceo).toBe("Nicholas Richard Thomas Dunnington");
    expect(form.deputies).toBe(form.ceo);
    expect(form.signers.map((s) => s.role)).toEqual(["Styrelseledamot", "Verkställande direktör"]);
  });

  it("använder hela perioden och endast valda roller i ansvarsfriheten", () => {
    const form = defaultAnnualForm();
    expect(dischargeDecisionText(form, "2026")).toBe("Stämman beslutade att bevilja styrelseledamoten, styrelsesuppleanten och verkställande direktören ansvarsfrihet för räkenskapsåret 2026-02-19 – 2026-12-31.");
    expect(dischargeDecisionText({ ...form, discharge: false, dischargeDeputy: false, dischargeCeo: false }, "2027")).toBe("Stämman beslutade att inte bevilja styrelseledamoten ansvarsfrihet för räkenskapsåret 2027-01-01 – 2027-12-31.");
  });

  it("kompletterar äldre tom justerare men bevarar egna nya val och jävsanteckningar", () => {
    expect(parseAnnualForm({ adjusters: "", board: "Egen ledamot" }).adjusters).toBe("Lovisa Helena Maria Svensson");
    const form = parseAnnualForm({ adjusters: "", dischargeCeo: false, ceo: "Egen VD", dischargeAbstentions: "Egen anteckning." });
    expect(form.adjusters).toBe("");
    expect(form.ceo).toBe("Egen VD");
    expect(form.dischargeAbstentions).toBe("Egen anteckning.");
  });
  it("utelämnar kontrollbalansräkning som standard och när sparad text avmarkeras", () => {
    const form = parseAnnualForm({ events: "Bolaget startade sin verksamhet.", controlBalanceText: "En kontrollbalansräkning upprättades." });
    expect(form.includeControlBalance).toBe(false);
    expect(annualEventsText(form)).toBe("Bolaget startade sin verksamhet.");
    expect(form.controlBalanceText).toBe("En kontrollbalansräkning upprättades.");
    expect(defaultAnnualForm().includeControlBalance).toBe(false);
  });

  it("tar med egen kontrollbalanstext bara när valet är på, utan motstridigt Inga", () => {
    const form = parseAnnualForm({ includeControlBalance: true, controlBalanceText: "En kontrollbalansräkning upprättades den 10 november." });
    expect(annualEventsText(form)).toBe("En kontrollbalansräkning upprättades den 10 november.");
    expect(annualEventsText({ ...form, events: "Bolaget startade sin verksamhet." })).toBe("Bolaget startade sin verksamhet.\n\nEn kontrollbalansräkning upprättades den 10 november.");
    expect(annualEventsText({ ...form, includeControlBalance: false })).not.toContain("kontrollbalansräkning");
  });

  it("begär en upplysning bara om kontrollbalansvalet är aktiverat", () => {
    const figures = { year: "2026", current: {}, previous: null, diff: 0 };
    const warning = "Upplysning om kontrollbalansräkning – fyll i text eller avmarkera valet";
    expect(annualReportMissing(defaultAnnualForm(), figures)).not.toContain(warning);
    expect(annualReportMissing({ ...defaultAnnualForm(), includeControlBalance: true }, figures)).toContain(warning);
    expect(annualReportMissing({ ...defaultAnnualForm(), includeControlBalance: true, controlBalanceText: "Egen upplysning." }, figures)).not.toContain(warning);
  });

  it("kräver de uppgifter Bolagsverket anger för stämmoprotokollet", () => {
    expect(minutesMissing(defaultAnnualForm())).toEqual([
      "Datum för stämman", "Ort för stämman (eller helt digital stämma)", "Stämmans ordförande",
      "Röstlängd med minst en aktieägare",
    ]);
    const filled = { ...defaultAnnualForm(), agmDate: "2027-05-10", agmDigital: true, chair: "A", board: "A",
      shareholders: [{ name: "A", proxy: "", shares: "250", votes: "250", shareClass: "Stamaktier" }] };
    expect(minutesMissing(filled)).toEqual([]);
  });

  it("behåller standardvärden för fält som saknas i en äldre sparning", () => {
    const form = parseAnnualForm({ seat: "Stockholm", signers: [], discharge: false });
    expect(form.seat).toBe("Stockholm");
    expect(form.signers).toHaveLength(2);
    expect(form.discharge).toBe(false);
    expect(form.orgNr).toBe("559573-1869");
  });

  it("skriver belopp med tecken som PDF-typsnittet klarar", () => {
    expect(formatKr(-1234567.4)).toBe("-1 234 567");
    expect(formatKr(0)).toBe("0");
  });

  it("anger 2026-02-19 – 2026-12-31 för första räkenskapsåret och hela kalenderår därefter", () => {
    expect(fiscalYearPeriod("2026")).toEqual({ start: "2026-02-19", end: "2026-12-31", label: "2026-02-19 – 2026-12-31", isFirst: true });
    expect(fiscalYearPeriod("2027")).toEqual({ start: "2027-01-01", end: "2027-12-31", label: "2027-01-01 – 2027-12-31", isFirst: false });
  });

  it("stöder två undertecknare på fastställelseintyget och behåller tidigare enskild sparning", () => {
    expect(defaultAnnualForm().certSigners).toHaveLength(2);
    const migrated = parseAnnualForm({ certSigner: "Anna Andersson" });
    expect(migrated.certSigners[0]).toEqual({ name: "Anna Andersson", role: "Styrelseledamot" });
    expect(migrated.certSigners).toHaveLength(2);

    const two = resolveCertSigners({
      ...defaultAnnualForm(),
      certSigners: [{ name: "Anna Andersson", role: "Styrelseledamot" }, { name: "Bo Berg", role: "Styrelseledamot" }],
    });
    expect(two).toHaveLength(2);
    expect(certIntroSubject(two)).toBe("Undertecknade styrelseledamöter");
    expect(certIntroSubject([two[0]!])).toBe("Undertecknad styrelseledamot");
    expect(certIntroSubject([two[0]!, { name: "Bo Berg", role: "VD" }])).toBe("Undertecknade");
  });
});
