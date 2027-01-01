/**
 * K2-årsredovisning, moms- och bokslutsverifikat ur huvudboken.
 * Ren räknelogik utan webbläsar- eller serverberoenden, så att samma siffror
 * används i förhandsvisningen, PDF:en och testerna.
 */

export const COMPANY_NAME = "Valverick AB";
export const COMPANY_ORG_NR = "559573-1869";
export const FIRST_FISCAL_YEAR = "2026";
export const FIRST_FISCAL_YEAR_START = "2026-02-19";
/** Bolagsskatt för räkenskapsår som börjar 2021 eller senare. */
export const CORPORATE_TAX_RATE = 0.206;

/** Räkenskapsårets start- och slutdatum: första året 2026-02-19 – 2026-12-31, därefter hela kalenderår. */
export function fiscalYearPeriod(year: string) {
  const isFirst = year === FIRST_FISCAL_YEAR;
  const start = isFirst ? FIRST_FISCAL_YEAR_START : `${year}-01-01`;
  const end = `${year}-12-31`;
  return { start, end, label: `${start} – ${end}`, isFirst };
}

export type VoucherType = "lopande" | "moms" | "bokslut";
export const VOUCHER_TYPES: { value: VoucherType; label: string; short: string }[] = [
  { value: "lopande", label: "Löpande verifikat", short: "Löpande" },
  { value: "moms", label: "Momsredovisningsverifikat", short: "Moms" },
  { value: "bokslut", label: "Bokslutsverifikat", short: "Bokslut" },
];
export const voucherTypeLabel = (type: string | null | undefined) =>
  VOUCHER_TYPES.find((t) => t.value === type)?.short ?? "Löpande";

export type LedgerVoucher = { id: string; voucher_date: string; voucher_type?: string | null };
/** Senaste oarkiverade avslutade året med bokföring, annars innevarande öppna år. */
export function defaultClosingYear(vouchers: LedgerVoucher[], currentYear: number, archivedYears: number[] = []): string {
  const archived = new Set(archivedYears);
  const years = [...new Set(vouchers.map((v) => Number(v.voucher_date.slice(0, 4))))]
    .filter((year) => Number.isInteger(year) && year <= currentYear && !archived.has(year))
    .sort((a, b) => b - a);
  let fallback = archived.size ? currentYear : currentYear - 1;
  while (archived.has(fallback)) fallback++;
  return String(years.find((year) => year < currentYear) ?? years[0] ?? fallback);
}
export type LedgerLine = { voucher_id: string; account_number: string; debit: number | string; credit: number | string };
export type PostingLine = { account_number: string; debit: string; credit: string };

type Range = [number, number];
type LeafDef = { key: string; label: string; ranges: Range[] };

/** Resultaträkningens poster. Värdet är kredit minus debet: intäkter positiva, kostnader negativa. */
export const RR_INCOME: LeafDef[] = [
  { key: "nettoomsattning", label: "Nettoomsättning", ranges: [[3000, 3799]] },
  { key: "lagerforandring", label: "Förändring av lager av produkter i arbete, färdiga varor och pågående arbete för annans räkning", ranges: [[4900, 4959]] },
  { key: "aktiverat", label: "Aktiverat arbete för egen räkning", ranges: [[3800, 3899]] },
  { key: "ovrigaIntakter", label: "Övriga rörelseintäkter", ranges: [[3900, 3999]] },
];
export const RR_COSTS: LeafDef[] = [
  { key: "handelsvaror", label: "Handelsvaror", ranges: [[4000, 4899], [4960, 4999]] },
  { key: "ovrigaExterna", label: "Övriga externa kostnader", ranges: [[5000, 6999]] },
  { key: "personal", label: "Personalkostnader", ranges: [[7000, 7699]] },
  { key: "avskrivningar", label: "Av- och nedskrivningar av materiella och immateriella anläggningstillgångar", ranges: [[7700, 7899]] },
  { key: "ovrigaKostnader", label: "Övriga rörelsekostnader", ranges: [[7900, 7999]] },
];
export const RR_FINANCIAL: LeafDef[] = [
  { key: "koncern", label: "Resultat från andelar i koncernföretag", ranges: [[8000, 8199]] },
  { key: "finAnl", label: "Resultat från övriga finansiella anläggningstillgångar", ranges: [[8200, 8299]] },
  { key: "ranteintakter", label: "Övriga ränteintäkter och liknande resultatposter", ranges: [[8300, 8399]] },
  { key: "rantekostnader", label: "Räntekostnader och liknande resultatposter", ranges: [[8400, 8499]] },
];
export const RR_DISPOSITIONS: LeafDef = { key: "bokslutsdisp", label: "Bokslutsdispositioner", ranges: [[8500, 8899]] };
export const RR_TAX: LeafDef = { key: "skatt", label: "Skatt på årets resultat", ranges: [[8900, 8989]] };
const RR_ALL = [...RR_INCOME, ...RR_COSTS, ...RR_FINANCIAL, RR_DISPOSITIONS, RR_TAX];

/** Tillgångar: debet minus kredit, ackumulerat till balansdagen. */
export const BS_FIXED: LeafDef[] = [
  { key: "immateriella", label: "Immateriella anläggningstillgångar", ranges: [[1000, 1099]] },
  { key: "materiella", label: "Materiella anläggningstillgångar", ranges: [[1100, 1299]] },
  { key: "finansiella", label: "Finansiella anläggningstillgångar", ranges: [[1300, 1399]] },
];
export const BS_CURRENT: LeafDef[] = [
  { key: "lager", label: "Varulager m.m.", ranges: [[1400, 1499]] },
  { key: "kundfordringar", label: "Kundfordringar", ranges: [[1500, 1599]] },
  { key: "ovrigaFordringar", label: "Övriga fordringar", ranges: [[1600, 1699]] },
  { key: "forutbetalda", label: "Förutbetalda kostnader och upplupna intäkter", ranges: [[1700, 1799]] },
  { key: "placeringar", label: "Kortfristiga placeringar", ranges: [[1800, 1899]] },
  { key: "kassaBank", label: "Kassa och bank", ranges: [[1900, 1999]] },
];
export const BS_RECEIVABLES = BS_CURRENT.filter((d) => ["kundfordringar", "ovrigaFordringar", "forutbetalda"].includes(d.key));

export function currentAssetGroups(leaves: K2Leaves) {
  return {
    receivables: BS_RECEIVABLES.reduce((sum, d) => sum + (leaves[d.key] ?? 0), 0),
    cash: leaves["kassaBank"] ?? 0,
  };
}

/** VD undertecknar i sin VD-roll, inte i rollen som suppleant. Andra roller lämnas orörda. */
export function annualSignerRole(role: string): string {
  return /\b(?:vd|verkställande direktör)\b/i.test(role) && /suppleant/i.test(role)
    ? "Verkställande direktör"
    : role.trim();
}
/** Eget kapital och skulder: kredit minus debet, ackumulerat till balansdagen. */
export const BS_RESTRICTED: LeafDef[] = [
  { key: "aktiekapital", label: "Aktiekapital", ranges: [[2080, 2084]] },
  { key: "reservfond", label: "Reservfond", ranges: [[2085, 2089]] },
];
export const BS_MIDDLE: LeafDef[] = [
  { key: "obeskattade", label: "Obeskattade reserver", ranges: [[2100, 2199]] },
  { key: "avsattningar", label: "Avsättningar", ranges: [[2200, 2299]] },
  { key: "langfristiga", label: "Långfristiga skulder", ranges: [[2300, 2399]] },
];
export const BS_SHORT: LeafDef[] = [
  { key: "leverantorsskulder", label: "Leverantörsskulder", ranges: [[2440, 2449]] },
  { key: "skatteskulder", label: "Skatteskulder", ranges: [[2500, 2599]] },
  { key: "ovrigaSkulder", label: "Övriga skulder", ranges: [[2400, 2439], [2450, 2499], [2600, 2899]] },
  { key: "upplupna", label: "Upplupna kostnader och förutbetalda intäkter", ranges: [[2900, 2999]] },
];
const FREE_EQUITY_RANGES: Range[] = [[2000, 2079], [2090, 2099]];
const BS_ASSETS = [...BS_FIXED, ...BS_CURRENT];
const BS_LIABILITIES = [...BS_RESTRICTED, ...BS_MIDDLE, ...BS_SHORT];

/** Poster som kan fyllas i för hand som jämförelsetal när föregående år inte är bokfört här. */
export const MANUAL_PREV_FIELDS: { key: string; label: string; group: string }[] = [
  ...RR_ALL.map((d) => ({ key: d.key, label: d.label, group: "Resultaträkning (kostnader anges med minus)" })),
  ...BS_ASSETS.map((d) => ({ key: d.key, label: d.label, group: "Tillgångar" })),
  ...BS_RESTRICTED.map((d) => ({ key: d.key, label: d.label, group: "Eget kapital och skulder" })),
  { key: "balanserat", label: "Balanserat resultat", group: "Eget kapital och skulder" },
  ...[...BS_MIDDLE, ...BS_SHORT].map((d) => ({ key: d.key, label: d.label, group: "Eget kapital och skulder" })),
];

export type K2Leaves = Record<string, number>;

const inRanges = (nr: number, ranges: Range[]) => ranges.some(([a, b]) => nr >= a && nr <= b);
const amount = (v: number | string) => Number(v || 0);
const pick = (l: K2Leaves, key: string) => l[key] ?? 0;
const sumOf = (l: K2Leaves, defs: LeafDef[]) => defs.reduce((s, d) => s + pick(l, d.key), 0);

export type K2Totals = ReturnType<typeof k2Totals>;

/** Summeringar enligt K2:s uppställningsform, utifrån avrundade poster. */
export function k2Totals(l: K2Leaves) {
  const rorelseintakter = sumOf(l, RR_INCOME);
  const rorelsekostnader = sumOf(l, RR_COSTS);
  const rorelseresultat = rorelseintakter + rorelsekostnader;
  const finansiella = sumOf(l, RR_FINANCIAL);
  const efterFinansiella = rorelseresultat + finansiella;
  const foreSkatt = efterFinansiella + pick(l, RR_DISPOSITIONS.key);
  const aretsResultat = foreSkatt + pick(l, RR_TAX.key) + pick(l, "oresavrundning");
  const anlaggning = sumOf(l, BS_FIXED);
  const omsattning = sumOf(l, BS_CURRENT);
  const tillgangar = anlaggning + omsattning;
  const bundet = sumOf(l, BS_RESTRICTED);
  const fritt = pick(l, "balanserat") + aretsResultat;
  const egetKapital = bundet + fritt;
  const kortfristiga = sumOf(l, BS_SHORT);
  const egetKapitalOchSkulder = egetKapital + sumOf(l, BS_MIDDLE) + kortfristiga;
  const soliditet = tillgangar
    ? ((egetKapital + pick(l, "obeskattade") * (1 - CORPORATE_TAX_RATE)) / tillgangar) * 100
    : 0;
  return {
    rorelseintakter, rorelsekostnader, rorelseresultat, finansiella, efterFinansiella, foreSkatt, aretsResultat,
    anlaggning, omsattning, tillgangar, bundet, fritt, egetKapital, kortfristiga, egetKapitalOchSkulder, soliditet,
  };
}

export type LedgerYear = {
  leaves: K2Leaves;
  /** Tillgångar minus eget kapital och skulder i huvudboken; noll när alla verifikat balanserar. */
  diff: number;
  hasData: boolean;
  /** Resultat före skatt i ören, utan konto 8910 och 8999. */
  resultBeforeTaxRaw: number;
  /** Årets resultat i ören, utan konto 8999. */
  resultRaw: number;
  bookedTax: number;
  /** Debet minus kredit på 8999 under året (det som redan förts om till 2099). */
  bookedResult: number;
};

/** Räknar fram årets poster ur huvudboken. Räkenskapsåret är kalenderåret. */
export function ledgerYear(vouchers: LedgerVoucher[], lines: LedgerLine[], year: string): LedgerYear {
  const dateOf = new Map(vouchers.map((v) => [v.id, v.voucher_date]));
  const end = `${year}-12-31`;
  const start = `${year}-01-01`;
  const inYear = new Map<number, number>();
  const cumulative = new Map<number, number>();
  let hasData = false;
  for (const line of lines) {
    const date = dateOf.get(line.voucher_id);
    const nr = Number(line.account_number);
    if (!date || date > end || !Number.isFinite(nr)) continue;
    const net = amount(line.debit) - amount(line.credit);
    cumulative.set(nr, (cumulative.get(nr) ?? 0) + net);
    if (date >= start) {
      hasData = true;
      inYear.set(nr, (inYear.get(nr) ?? 0) + net);
    }
  }
  const sumRanges = (source: Map<number, number>, ranges: Range[]) => {
    let total = 0;
    for (const [nr, net] of source) if (inRanges(nr, ranges)) total += net;
    return total;
  };
  const leaves: K2Leaves = {};
  for (const d of RR_ALL) leaves[d.key] = Math.round(-sumRanges(inYear, d.ranges));
  for (const d of BS_ASSETS) leaves[d.key] = Math.round(sumRanges(cumulative, d.ranges));
  for (const d of BS_LIABILITIES) leaves[d.key] = Math.round(-sumRanges(cumulative, d.ranges));

  const assetsRaw = sumRanges(cumulative, [[1000, 1999]]);
  const debtsRaw = -sumRanges(cumulative, [[2080, 2089], [2100, 2999]]);
  const freeBookedRaw = -sumRanges(cumulative, FREE_EQUITY_RANGES);
  const resultAllYearsRaw = -sumRanges(cumulative, [[3000, 8999]]);
  const resultRaw = -sumRanges(inYear, [[3000, 8989]]);
  const diff = assetsRaw - debtsRaw - freeBookedRaw - resultAllYearsRaw;

  leaves["balanserat"] = 0;
  const rounded = k2Totals(leaves);
  // Fritt eget kapital som inte är årets resultat; öresavrundningen läggs här så att balansräkningen går ihop.
  leaves["balanserat"] = Math.abs(diff) < 0.5
    ? rounded.tillgangar - rounded.egetKapitalOchSkulder
    : Math.round(freeBookedRaw + resultAllYearsRaw - resultRaw);
  if (year === FIRST_FISCAL_YEAR && Math.abs(diff) < 0.005) {
    // Första årets verkliga balanserade kapital hålls skilt från rapportens avrundning.
    // Bara helkronorsrapporten justeras; resultatRaw och bokslutsverifikat behåller örena.
    leaves["balanserat"] = Math.round(freeBookedRaw + resultAllYearsRaw - resultRaw);
    const firstYearTotals = k2Totals(leaves);
    leaves["oresavrundning"] = firstYearTotals.tillgangar - firstYearTotals.egetKapitalOchSkulder;
  }

  const bookedTax = sumRanges(inYear, [[8900, 8989]]);
  return {
    leaves, diff, hasData,
    resultBeforeTaxRaw: resultRaw + bookedTax,
    resultRaw,
    bookedTax,
    bookedResult: sumRanges(inYear, [[8990, 8999]]),
  };
}

export type EquityRow = { label: string; aktiekapital: number; balanserat: number; arets: number };

/** Förändringar i eget kapital mellan två balansdagar. */
export function equityChanges(current: K2Leaves, previous: K2Leaves | null): EquityRow[] {
  const prev = previous ?? {};
  const prevResult = previous ? k2Totals(previous).aretsResultat : 0;
  const result = k2Totals(current).aretsResultat;
  const opening = { aktiekapital: pick(prev, "aktiekapital"), balanserat: pick(prev, "balanserat"), arets: prevResult };
  const closing = { aktiekapital: pick(current, "aktiekapital"), balanserat: pick(current, "balanserat"), arets: result };
  const rows: EquityRow[] = [{ label: "Belopp vid årets ingång", ...opening }];
  if (prevResult) rows.push({ label: "Disposition enligt årsstämmobeslut", aktiekapital: 0, balanserat: prevResult, arets: -prevResult });
  const capitalChange = closing.aktiekapital - opening.aktiekapital;
  if (capitalChange) rows.push({ label: opening.aktiekapital ? "Förändring av aktiekapital" : "Inbetalt aktiekapital", aktiekapital: capitalChange, balanserat: 0, arets: 0 });
  const otherChange = closing.balanserat - opening.balanserat - prevResult;
  if (otherChange) rows.push({ label: otherChange < 0 ? "Utdelning och övriga förändringar" : "Övriga förändringar", aktiekapital: 0, balanserat: otherChange, arets: 0 });
  rows.push({ label: "Årets resultat", aktiekapital: 0, balanserat: 0, arets: result });
  rows.push({ label: "Belopp vid årets utgång", ...closing });
  return rows;
}

const fixed = (n: number) => n.toFixed(2);

/**
 * Momsredovisningsverifikat: periodens saldon på momskontona (26xx utom 2650) förs om till 2650.
 * `net` är debet minus kredit per konto i perioden, inklusive tidigare momsverifikat,
 * så att en redan omförd period ger tomt resultat.
 */
export function vatSettlementLines(net: Map<string, number>): PostingLine[] {
  const rows: PostingLine[] = [];
  let toSettle = 0;
  for (const [account, value] of [...net.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const nr = Number(account);
    if (nr < 2610 || nr > 2649) continue;
    const rounded = Math.round(value * 100) / 100;
    if (Math.abs(rounded) < 0.005) continue;
    rows.push(rounded > 0
      ? { account_number: account, debit: "", credit: fixed(rounded) }
      : { account_number: account, debit: fixed(-rounded), credit: "" });
    toSettle += rounded;
  }
  if (!rows.length) return [];
  toSettle = Math.round(toSettle * 100) / 100;
  if (Math.abs(toSettle) >= 0.005) {
    // Positivt saldo = mer ingående än utgående moms = fordran på 2650.
    rows.push(toSettle > 0
      ? { account_number: "2650", debit: fixed(toSettle), credit: "" }
      : { account_number: "2650", debit: "", credit: fixed(-toSettle) });
  }
  return rows;
}

/** Förslag på årets skatt: 20,6 % av ett positivt resultat före skatt, avrundat nedåt till hela kronor. */
export function suggestedTax(resultBeforeTax: number) {
  return resultBeforeTax > 0 ? Math.floor(resultBeforeTax * CORPORATE_TAX_RATE) : 0;
}

export function taxClosingLines(resultBeforeTax: number): PostingLine[] {
  const tax = suggestedTax(resultBeforeTax);
  if (!tax) return [];
  return [
    { account_number: "8910", debit: fixed(tax), credit: "" },
    { account_number: "2510", debit: "", credit: fixed(tax) },
  ];
}

/** Bokslutsverifikat som för årets resultat till eget kapital; `remaining` är det som ännu inte förts om. */
export function resultClosingLines(remaining: number): PostingLine[] {
  const value = Math.round(remaining * 100) / 100;
  if (Math.abs(value) < 0.005) return [];
  return value > 0
    ? [{ account_number: "8999", debit: fixed(value), credit: "" }, { account_number: "2099", debit: "", credit: fixed(value) }]
    : [{ account_number: "2099", debit: fixed(-value), credit: "" }, { account_number: "8999", debit: "", credit: fixed(-value) }];
}

// ---- Uppgifter som fylls i för hand ----

export type Signer = { name: string; role: string };
export type Shareholder = { name: string; proxy: string; shares: string; votes: string; shareClass: string };

export type AnnualForm = {
  orgNr: string;
  seat: string;
  business: string;
  events: string;
  includeControlBalance: boolean;
  controlBalanceText: string;
  employees: string;
  employeesPrev: string;
  dividend: string;
  manualPrev: boolean;
  prev: Record<string, string>;
  noteFixedAssets: string;
  noteLongTermDebt: string;
  notePledged: string;
  noteContingent: string;
  noteAfterYear: string;
  signPlace: string;
  signDate: string;
  signers: Signer[];
  certSigners: Signer[];
  certDate: string;
  agmDate: string;
  agmPlace: string;
  agmDigital: boolean;
  chair: string;
  secretary: string;
  adjusters: string;
  shareholders: Shareholder[];
  allSharesPresent: boolean;
  discharge: boolean;
  dischargeDeputy: boolean;
  dischargeCeo: boolean;
  dischargeAbstentions: string;
  ceo: string;
  board: string;
  deputies: string;
  auditor: string;
  fees: string;
  otherDecisions: string;
};

export function defaultAnnualForm(): AnnualForm {
  return {
    orgNr: COMPANY_ORG_NR, seat: "", business: "", events: "Inga väsentliga händelser har förekommit under räkenskapsåret.",
    includeControlBalance: false, controlBalanceText: "",
    employees: "0", employeesPrev: "", dividend: "0", manualPrev: false, prev: {},
    noteFixedAssets: "", noteLongTermDebt: "", notePledged: "", noteContingent: "", noteAfterYear: "",
    signPlace: "", signDate: "", signers: [{ name: "Lovisa Helena Maria Svensson", role: "Styrelseledamot" }, { name: "Nicholas Richard Thomas Dunnington", role: "Verkställande direktör" }],
    certSigners: [{ name: "", role: "Styrelseledamot" }, { name: "", role: "Styrelseledamot" }], certDate: "",
    agmDate: "", agmPlace: "", agmDigital: false, chair: "", secretary: "", adjusters: "Lovisa Helena Maria Svensson",
    shareholders: [{ name: "", proxy: "", shares: "", votes: "", shareClass: "Stamaktier" }],
    allSharesPresent: true, discharge: true, board: "Lovisa Helena Maria Svensson", deputies: "Nicholas Richard Thomas Dunnington", auditor: "", fees: "Inget arvode ska utgå till styrelsen.",
    ceo: "Nicholas Richard Thomas Dunnington", dischargeDeputy: true, dischargeCeo: true,
    dischargeAbstentions: "Nicholas Richard Thomas Dunnington deltog inte i beslutet om sin ansvarsfrihet och Lovisa Helena Maria Svensson deltog inte i beslutet om sin.",
    otherDecisions: "",
  };
}

/** Sparade uppgifter läggs ovanpå standardvärdena, så äldre sparningar tål nya fält. */
export function parseAnnualForm(saved: unknown): AnnualForm {
  const base = defaultAnnualForm();
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return base;
  const source = saved as Record<string, unknown>;
  const out = { ...base } as Record<string, unknown>;
  for (const [key, fallback] of Object.entries(base)) {
    const value = source[key];
    if (Array.isArray(fallback)) { if (Array.isArray(value) && value.length) out[key] = value; }
    else if (fallback !== null && typeof fallback === "object") { if (value && typeof value === "object" && !Array.isArray(value)) out[key] = value; }
    else if (typeof value === typeof fallback) out[key] = value;
  }
  if ((!Array.isArray(source["certSigners"]) || !source["certSigners"].length) && typeof source["certSigner"] === "string" && source["certSigner"].trim()) {
    out["certSigners"] = [{ name: source["certSigner"].trim(), role: "Styrelseledamot" }, { name: "", role: "Styrelseledamot" }];
  }
  // Komplettera den tidigare tomma justeraren, men behåll ett uttryckligt val i nya sparningar.
  if (!("dischargeCeo" in source) && typeof source["adjusters"] === "string" && !source["adjusters"].trim()) {
    out["adjusters"] = base.adjusters;
  }
  for (const key of ["signers", "certSigners"] as const) {
    const signers = out[key] as Signer[];
    out[key] = signers.map((signer) => ({ ...signer, role: annualSignerRole(signer.role) }));
  }
  return out as AnnualForm;
}

/** Valda roller i beslutet; VD utses inte av stämman utan anges endast för ansvarsfriheten. */
export function dischargeDecisionText(form: AnnualForm, year: string): string {
  const roles = ["styrelseledamoten", ...(form.dischargeDeputy ? ["styrelsesuppleanten"] : []), ...(form.dischargeCeo ? ["verkställande direktören"] : [])];
  const last = roles[roles.length - 1] ?? "styrelseledamoten";
  const subject = roles.length > 1 ? `${roles.slice(0, -1).join(", ")} och ${last}` : last;
  return `Stämman beslutade att ${form.discharge ? "" : "inte "}bevilja ${subject} ansvarsfrihet för räkenskapsåret ${fiscalYearPeriod(year).label}.`;
}

/** Undertecknare på fastställelseintyget; faller tillbaka på årsredovisningens undertecknare om fälten lämnats tomma. */
export function resolveCertSigners(form: AnnualForm): Signer[] {
  const clean = (list: Signer[]) => list
    .filter((s) => s.name.trim())
    .map((s) => ({ name: s.name.trim(), role: annualSignerRole(s.role) || "Styrelseledamot" }));
  const cert = clean(form.certSigners);
  if (cert.length) return cert;
  const board = clean(form.signers);
  if (board.length) return board;
  return form.certSigners.map((s) => ({ name: "", role: s.role.trim() || "Styrelseledamot" }));
}

/** Inledningstext för fastställelseintyget i singular eller plural efter antal undertecknare. */
export function certIntroSubject(signers: Signer[]): string {
  if (signers.length <= 1) return `Undertecknad ${(signers[0]?.role.trim() || "styrelseledamot").toLowerCase()}`;
  const allBoard = signers.every((s) => (s.role.trim() || "styrelseledamot").toLowerCase() === "styrelseledamot");
  return allBoard ? "Undertecknade styrelseledamöter" : "Undertecknade";
}

/** Valfri upplysning; avmarkerat val utelämnar även tidigare sparad text. */
export function annualEventsText(form: AnnualForm): string {
  const fallback = "Inga väsentliga händelser har förekommit under räkenskapsåret.";
  const events = form.events.trim();
  const control = form.includeControlBalance ? form.controlBalanceText.trim() : "";
  if (!control) return events || fallback;
  return [events === fallback ? "" : events, control].filter(Boolean).join("\n\n");
}

export const parseKr = (v: string | undefined) => {
  const n = Number(String(v ?? "").replace(/\s/g, "").replace(",", ".").replace("−", "-"));
  return Number.isFinite(n) ? Math.round(n) : 0;
};

/** Jämförelsetal som fyllts i för hand, i samma form som årets poster. */
export function manualPrevLeaves(prev: Record<string, string>): K2Leaves {
  const leaves: K2Leaves = {};
  for (const field of MANUAL_PREV_FIELDS) leaves[field.key] = parseKr(prev[field.key]);
  return leaves;
}

export type AnnualFigures = {
  year: string;
  current: K2Leaves;
  previous: K2Leaves | null;
  diff: number;
};

/** Poster och upplysningar som måste finnas innan årsredovisningen är färdig. */
export function annualReportMissing(form: AnnualForm, figures: AnnualFigures): string[] {
  const missing: string[] = [];
  const need = (ok: boolean, label: string) => { if (!ok) missing.push(label); };
  const totals = k2Totals(figures.current);
  need(/^\d{6}-\d{4}$/.test(form.orgNr.trim()), "Organisationsnummer");
  need(!!form.seat.trim(), "Styrelsens säte");
  need(!!form.business.trim(), "Beskrivning av verksamheten");
  need(!form.includeControlBalance || !!form.controlBalanceText.trim(), "Upplysning om kontrollbalansräkning – fyll i text eller avmarkera valet");
  need(form.employees.trim() !== "", "Medelantal anställda");
  need(!!form.signPlace.trim() && !!form.signDate, "Ort och datum för underskrift");
  need(form.signers.some((s) => s.name.trim()), "Minst en undertecknare");
  need(Math.abs(figures.diff) < 0.5 && totals.tillgangar === totals.egetKapitalOchSkulder, "Balansräkningen balanserar inte – kontrollera verifikaten");
  need(parseKr(form.dividend) >= 0 && parseKr(form.dividend) <= Math.max(0, totals.fritt), "Utdelningen ryms inte i fritt eget kapital");
  need(!totals.anlaggning || !!form.noteFixedAssets.trim(), "Not om anläggningstillgångar");
  need(!pick(figures.current, "langfristiga") || !!form.noteLongTermDebt.trim(), "Not om långfristiga skulder");
  return missing;
}

/** Uppgifter som Bolagsverket kräver i ett stämmoprotokoll. */
export function minutesMissing(form: AnnualForm): string[] {
  const missing: string[] = [];
  const need = (ok: boolean, label: string) => { if (!ok) missing.push(label); };
  need(/^\d{6}-\d{4}$/.test(form.orgNr.trim()), "Organisationsnummer");
  need(!!form.agmDate, "Datum för stämman");
  need(form.agmDigital || !!form.agmPlace.trim(), "Ort för stämman (eller helt digital stämma)");
  need(!!form.chair.trim(), "Stämmans ordförande");
  const holders = form.shareholders.filter((s) => s.name.trim());
  need(holders.length > 0, "Röstlängd med minst en aktieägare");
  need(holders.every((s) => s.shares.trim() && s.votes.trim()), "Antal aktier och röster för varje aktieägare");
  need(!!form.board.trim(), "Vald styrelse");
  return missing;
}

/** Hela kronor med vanligt mellanslag som tusentalsavgränsare (tecken som PDF-typsnittet klarar). */
export function formatKr(n: number) {
  const value = Math.round(n);
  const digits = String(Math.abs(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return value < 0 ? `-${digits}` : digits;
}
