import { createFormalPdf, type PdfRow } from "./formal-pdf";
import {
  BS_CURRENT, BS_FIXED, BS_MIDDLE, BS_RECEIVABLES, BS_RESTRICTED, BS_SHORT, COMPANY_NAME, RR_COSTS, RR_DISPOSITIONS, RR_FINANCIAL,
  RR_INCOME, RR_TAX, annualEventsText, annualReportMissing, annualSignerRole, certIntroSubject, currentAssetGroups, equityChanges, fiscalYearPeriod, formatKr, k2Totals, parseKr, resolveCertSigners,
  type AnnualFigures, type AnnualForm, type K2Leaves,
} from "./k2-report";

const blank = (value: string, width = 24) => value.trim() || "_".repeat(width);

/** Noterna som faktiskt behövs för bolaget, i den ordning de numreras. */
export function requiredNotes(form: AnnualForm, figures: AnnualFigures) {
  const totals = k2Totals(figures.current);
  const prevFixed = figures.previous ? k2Totals(figures.previous).anlaggning : 0;
  const notes: { key: string; title: string }[] = [
    { key: "principer", title: "Redovisningsprinciper" },
    { key: "anstallda", title: "Medelantalet anställda" },
  ];
  if (totals.anlaggning || prevFixed || form.noteFixedAssets.trim()) notes.push({ key: "anlaggning", title: "Anläggningstillgångar" });
  if ((figures.current["langfristiga"] ?? 0) || form.noteLongTermDebt.trim()) notes.push({ key: "langfristiga", title: "Långfristiga skulder" });
  if (form.notePledged.trim() || form.noteContingent.trim()) notes.push({ key: "sakerheter", title: "Ställda säkerheter och eventualförpliktelser" });
  if (form.noteAfterYear.trim()) notes.push({ key: "efter", title: "Väsentliga händelser efter räkenskapsårets slut" });
  return notes.map((n, i) => ({ ...n, nr: i + 1 }));
}

/** K2-årsredovisning enligt bolagets mall: förvaltningsberättelse, RR, BR, nödvändiga noter, underskrifter och fastställelseintyg. */
export async function createAnnualReportPdf(form: AnnualForm, figures: AnnualFigures): Promise<Uint8Array> {
  const { year, current, previous } = figures;
  const prevYear = String(Number(year) - 1);
  const period = fiscalYearPeriod(year);
  const cur = k2Totals(current);
  const prev = previous ? k2Totals(previous) : null;
  const draft = annualReportMissing(form, figures).length > 0;
  const orgNr = blank(form.orgNr, 12);
  const pdf = await createFormalPdf(`${COMPANY_NAME}  ·  Org.nr ${orgNr}  ·  Årsredovisning ${year}${draft ? "  ·  UTKAST" : ""}`);
  const notes = requiredNotes(form, figures);
  const noteRef = (key: string) => { const n = notes.find((x) => x.key === key); return n ? String(n.nr) : ""; };

  const hasPrev = !!previous;
  const labelW = hasPrev ? pdf.width - 36 - 2 * 92 : pdf.width - 36 - 110;
  const columns = hasPrev
    ? [{ width: labelW }, { width: 36 }, { width: 92, align: "right" as const }, { width: 92, align: "right" as const }]
    : [{ width: labelW }, { width: 36 }, { width: 110, align: "right" as const }];
  const nums = (a: number, b: number | undefined) => (hasPrev ? [formatKr(a), formatKr(b ?? 0)] : [formatKr(a)]);
  const leaf = (def: { key: string; label: string }, opts: { always?: boolean; note?: string; indent?: number } = {}): PdfRow[] => {
    const a = current[def.key] ?? 0, b = previous?.[def.key] ?? 0;
    if (!a && !b && !opts.always) return [];
    return [{ cells: [def.label, opts.note ?? "", ...nums(a, b)], ...(opts.indent ? { indent: opts.indent } : {}) }];
  };
  const total = (label: string, a: number, b: number | undefined, strong = true): PdfRow =>
    ({ cells: [label, "", ...nums(a, b)], bold: strong, ruleAbove: true });
  const heading = (label: string): PdfRow => ({ cells: [label], bold: true, gapAbove: 6 });

  // ---- Försättsblad ----
  pdf.gap(150);
  pdf.centered("ÅRSREDOVISNING", 26, true);
  pdf.gap(6);
  pdf.centered("för", 12);
  pdf.gap(6);
  pdf.centered(COMPANY_NAME.toUpperCase(), 22, true);
  pdf.gap(20);
  pdf.centered(`Org.nr ${orgNr}`, 12);
  pdf.centered(`Räkenskapsåret ${period.label}`, 12);
  pdf.centered(`Styrelsens säte: ${blank(form.seat, 16)}`, 12);
  if (draft) { pdf.gap(30); pdf.centered("UTKAST – uppgifter saknas eller behöver kontrolleras", 11, true, "muted"); }
  pdf.gap(90);
  pdf.centered("Innehåll", 11, true);
  for (const item of ["Förvaltningsberättelse", "Resultaträkning", "Balansräkning", "Noter", "Underskrifter", "Fastställelseintyg"]) pdf.centered(item, 10.5);

  // ---- Förvaltningsberättelse ----
  pdf.newPage();
  pdf.h1("Förvaltningsberättelse");
  pdf.p(`Styrelsen för ${COMPANY_NAME}, org.nr ${orgNr}, avger härmed årsredovisning för räkenskapsåret ${period.label}. Belopp anges i kronor om inget annat anges.`);
  pdf.h2("Verksamheten");
  pdf.p(`Bolaget har sitt säte i ${blank(form.seat, 16)}.`);
  pdf.p(form.business.trim() || "Bolaget bedriver " + "_".repeat(50));
  pdf.h2("Väsentliga händelser under räkenskapsåret");
  pdf.p(annualEventsText(form));

  pdf.h2("Flerårsöversikt");
  const tkr = (n: number) => formatKr(n / 1000);
  const overviewCols = hasPrev
    ? [{ width: pdf.width - 2 * 92 }, { width: 92, align: "right" as const }, { width: 92, align: "right" as const }]
    : [{ width: pdf.width - 110 }, { width: 110, align: "right" as const }];
  const pair = (a: string, b: string) => (hasPrev ? [a, b] : [a]);
  pdf.table(overviewCols, [
    { cells: ["Nettoomsättning (tkr)", ...pair(tkr(current["nettoomsattning"] ?? 0), tkr(previous?.["nettoomsattning"] ?? 0))] },
    { cells: ["Resultat efter finansiella poster (tkr)", ...pair(tkr(cur.efterFinansiella), tkr(prev?.efterFinansiella ?? 0))] },
    { cells: ["Balansomslutning (tkr)", ...pair(tkr(cur.tillgangar), tkr(prev?.tillgangar ?? 0))] },
    { cells: ["Soliditet (%)", ...pair(formatKr(cur.soliditet), formatKr(prev?.soliditet ?? 0))] },
  ], ["", ...pair(year, prevYear)]);

  pdf.h2("Förändringar i eget kapital");
  const eqW = (pdf.width - 112) / 4;
  pdf.table(
    [{ width: 112 }, ...Array.from({ length: 4 }, () => ({ width: eqW, align: "right" as const }))],
    equityChanges(current, previous).map((r, i, all) => ({
      cells: [r.label, formatKr(r.aktiekapital), formatKr(r.balanserat), formatKr(r.arets), formatKr(r.aktiekapital + r.balanserat + r.arets)],
      ...(i === all.length - 1 ? { bold: true, ruleAbove: true } : {}),
    })),
    ["", "Aktiekapital", "Balanserat resultat", "Årets resultat", "Summa"],
  );

  pdf.h2("Resultatdisposition");
  const dividend = Math.max(0, parseKr(form.dividend));
  const available = (current["balanserat"] ?? 0) + cur.aretsResultat;
  pdf.keep(120);
  pdf.p("Till årsstämmans förfogande står följande resultat:");
  const dispCols = [{ width: pdf.width - 130 }, { width: 130, align: "right" as const }];
  pdf.table(dispCols, [
    { cells: ["Balanserat resultat", formatKr(current["balanserat"] ?? 0)] },
    { cells: ["Årets resultat", formatKr(cur.aretsResultat)] },
    { cells: ["Summa", formatKr(available)], bold: true, ruleAbove: true },
  ]);
  pdf.p("Styrelsen föreslår följande resultatdisposition:");
  pdf.table(dispCols, [
    ...(dividend ? [{ cells: ["till aktieägarna utdelas", formatKr(dividend)] }] : []),
    { cells: ["i ny räkning överförs", formatKr(available - dividend)] },
    { cells: ["Summa", formatKr(available)], bold: true, ruleAbove: true },
  ]);
  pdf.p(dividend ? `Styrelsen föreslår en utdelning om ${formatKr(dividend)} kr.` : available < 0
    ? `Styrelsen föreslår att den ansamlade förlusten, ${formatKr(Math.abs(available))} kr, överförs i ny räkning.`
    : `Styrelsen föreslår att ${formatKr(available)} kr överförs i ny räkning.`);
  pdf.p("Beträffande bolagets resultat och ställning i övrigt hänvisas till efterföljande resultat- och balansräkning samt noter.");

  // ---- Resultaträkning ----
  pdf.newPage();
  pdf.h1("Resultaträkning");
  const financialRows = RR_FINANCIAL.flatMap((d) => leaf(d));
  const periodHeader = (y: string) => fiscalYearPeriod(y).label.replace(" – ", " –\n");
  const rrHeader = ["Belopp i kr", "Not", ...pair(periodHeader(year), periodHeader(prevYear))];
  pdf.table(columns, [
    heading("Rörelseintäkter, lagerförändringar m.m."),
    ...RR_INCOME.flatMap((d) => leaf(d, { always: d.key === "nettoomsattning" })),
    total("Summa rörelseintäkter, lagerförändringar m.m.", cur.rorelseintakter, prev?.rorelseintakter),
    heading("Rörelsekostnader"),
    ...RR_COSTS.flatMap((d) => leaf(d, { always: d.key === "ovrigaExterna", note: d.key === "personal" ? noteRef("anstallda") : "" })),
    total("Summa rörelsekostnader", cur.rorelsekostnader, prev?.rorelsekostnader),
    { ...total("Rörelseresultat", cur.rorelseresultat, prev?.rorelseresultat), gapAbove: 6 },
    ...(financialRows.length ? [
      heading("Finansiella poster"),
      ...financialRows,
      total("Summa finansiella poster", cur.finansiella, prev?.finansiella),
    ] : []),
    { ...total("Resultat efter finansiella poster", cur.efterFinansiella, prev?.efterFinansiella), gapAbove: 6 },
    ...leaf(RR_DISPOSITIONS),
    { ...total("Resultat före skatt", cur.foreSkatt, prev?.foreSkatt), gapAbove: 6 },
    ...leaf(RR_TAX, { always: true }),
    ...leaf({ key: "oresavrundning", label: "Öresavrundning" }),
    { ...total("ÅRETS RESULTAT", cur.aretsResultat, prev?.aretsResultat), gapAbove: 6 },
  ], rrHeader);

  // ---- Balansräkning ----
  pdf.newPage();
  pdf.h1("Balansräkning");
  const bsHeader = ["Belopp i kr", "Not", ...pair(period.end, `${prevYear}-12-31`)];
  const hasFixed = cur.anlaggning !== 0 || (prev?.anlaggning ?? 0) !== 0;
  const groups = currentAssetGroups(current);
  const prevGroups = previous ? currentAssetGroups(previous) : null;
  const receivableRows = BS_RECEIVABLES.flatMap((d) => leaf(d));
  pdf.table(columns, [
    { cells: ["TILLGÅNGAR"], bold: true },
    ...(hasFixed ? [
      heading("Anläggningstillgångar"),
      ...BS_FIXED.flatMap((d) => leaf(d, { note: noteRef("anlaggning") })),
      total("Summa anläggningstillgångar", cur.anlaggning, prev?.anlaggning),
    ] : []),
    heading("Omsättningstillgångar"),
    ...BS_CURRENT.filter((d) => d.key === "lager").flatMap((d) => leaf(d)),
    ...(receivableRows.length ? [
      heading("Kortfristiga fordringar"),
      ...receivableRows,
      total("Summa kortfristiga fordringar", groups.receivables, prevGroups?.receivables),
    ] : []),
    ...BS_CURRENT.filter((d) => d.key === "placeringar").flatMap((d) => leaf(d)),
    heading("Kassa och bank"),
    ...BS_CURRENT.filter((d) => d.key === "kassaBank").flatMap((d) => leaf(d, { always: true })),
    total("Summa kassa och bank", groups.cash, prevGroups?.cash),
    total("Summa omsättningstillgångar", cur.omsattning, prev?.omsattning),
    { ...total("SUMMA TILLGÅNGAR", cur.tillgangar, prev?.tillgangar), gapAbove: 6 },
  ], bsHeader);

  const leafOf = (leaves: K2Leaves | null, key: string) => leaves?.[key] ?? 0;
  pdf.table(columns, [
    { cells: ["EGET KAPITAL OCH SKULDER"], bold: true },
    heading("Eget kapital"),
    { cells: ["Bundet eget kapital"], bold: true },
    ...BS_RESTRICTED.flatMap((d) => leaf(d, { always: d.key === "aktiekapital" })),
    total("Summa bundet eget kapital", cur.bundet, prev?.bundet),
    { cells: ["Fritt eget kapital"], bold: true, gapAbove: 4 },
    { cells: ["Balanserat resultat", "", ...nums(leafOf(current, "balanserat"), leafOf(previous, "balanserat"))] },
    { cells: ["Årets resultat", "", ...nums(cur.aretsResultat, prev?.aretsResultat)] },
    total("Summa fritt eget kapital", cur.fritt, prev?.fritt),
    { ...total("Summa eget kapital", cur.egetKapital, prev?.egetKapital), gapAbove: 4 },
    ...BS_MIDDLE.flatMap((d) => leaf(d, { note: d.key === "langfristiga" ? noteRef("langfristiga") : "" }).map((r) => ({ ...r, bold: true, gapAbove: 6 }))),
    heading("Kortfristiga skulder"),
    ...BS_SHORT.flatMap((d) => leaf(d)),
    total("Summa kortfristiga skulder", cur.kortfristiga, prev?.kortfristiga),
    { ...total("SUMMA EGET KAPITAL OCH SKULDER", cur.egetKapitalOchSkulder, prev?.egetKapitalOchSkulder), gapAbove: 6 },
  ], bsHeader);

  // ---- Noter ----
  pdf.newPage();
  pdf.h1("Noter");
  for (const note of notes) {
    pdf.h2(`Not ${note.nr} – ${note.title}`);
    if (note.key === "principer") {
      pdf.p("Årsredovisningen har upprättats enligt årsredovisningslagen och Bokföringsnämndens allmänna råd BFNAR 2016:10 Årsredovisning i mindre företag (K2).");
    } else if (note.key === "anstallda") {
      pdf.table(overviewCols, [{ cells: ["Medelantalet anställda", ...pair(blank(form.employees, 4), form.employeesPrev.trim() || "0")] }], ["", ...pair(year, prevYear)]);
    } else if (note.key === "anlaggning") {
      pdf.p(blank(form.noteFixedAssets, 60));
    } else if (note.key === "langfristiga") {
      pdf.p(blank(form.noteLongTermDebt, 60));
    } else if (note.key === "sakerheter") {
      pdf.p(noteSentence(`Ställda säkerheter: ${form.notePledged.trim() || "Inga"}`));
      pdf.p(noteSentence(`Eventualförpliktelser: ${form.noteContingent.trim() || "Inga"}`));
    } else if (note.key === "efter") {
      pdf.p(noteSentence(form.noteAfterYear.trim()));
    }
  }

  // ---- Underskrifter ----
  pdf.h1("Underskrifter");
  pdf.p(`${blank(form.signPlace, 16)} ${blank(form.signDate, 12)}`);
  const signers = form.signers.filter((s) => s.name.trim());
  for (const signer of signers.length ? signers : [{ name: "", role: "Styrelseledamot" }]) pdf.signature(signer.name.trim(), annualSignerRole(signer.role));

  // ---- Fastställelseintyg ----
  pdf.newPage();
  pdf.h1("Fastställelseintyg");
  const certSigners = resolveCertSigners(form);
  pdf.p(`${certIntroSubject(certSigners)} i ${COMPANY_NAME} intygar att resultaträkningen och balansräkningen i årsredovisningen har fastställts på årsstämma ${blank(form.agmDate, 12)}.`);
  pdf.p("Årsstämman beslutade att disponera bolagets resultat i enlighet med styrelsens förslag till resultatdisposition i förvaltningsberättelsen.");
  pdf.p(`${certSigners.length > 1 ? "Vi" : "Jag"} intygar även att denna kopia av årsredovisningen överensstämmer med originalet.`);
  pdf.p(`${blank(form.signPlace, 16)} ${blank(form.certDate, 12)}`);
  for (const signer of certSigners) pdf.signature(signer.name, annualSignerRole(signer.role));

  return pdf.save();
}

const noteSentence = (text: string) => /[.!?]$/.test(text) ? text : `${text}.`;
