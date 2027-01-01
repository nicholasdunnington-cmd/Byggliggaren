import { createFormalPdf } from "./formal-pdf";
import { COMPANY_NAME, dischargeDecisionText, fiscalYearPeriod, formatKr, k2Totals, parseKr, type AnnualFigures, type AnnualForm } from "./k2-report";

const blank = (value: string, width = 24) => value.trim() || "_".repeat(width);

/**
 * Årsstämmoprotokoll med det innehåll Bolagsverket anger (7 kap. 48–49 §§ aktiebolagslagen):
 * företagsnamn och organisationsnummer, ordförande, justerare, datum, ort eller digital stämma,
 * röstlängd och dess godkännande, övriga beslut samt underskrifter.
 */
export async function createAgmMinutesPdf(form: AnnualForm, figures: AnnualFigures): Promise<Uint8Array> {
  const { year, current } = figures;
  const period = fiscalYearPeriod(year);
  const totals = k2Totals(current);
  const orgNr = blank(form.orgNr, 12);
  const pdf = await createFormalPdf(`${COMPANY_NAME}  ·  Org.nr ${orgNr}  ·  Protokoll från årsstämma`);
  const chair = form.chair.trim();
  const secretary = form.secretary.trim();
  const adjusters = form.adjusters.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  const holders = form.shareholders.filter((s) => s.name.trim());
  const dividend = Math.max(0, parseKr(form.dividend));
  const available = (current["balanserat"] ?? 0) + totals.aretsResultat;
  let nr = 0;
  const item = (title: string, ...paragraphs: string[]) => {
    nr += 1;
    pdf.keep(60);
    pdf.h2(`§ ${nr}  ${title}`);
    for (const text of paragraphs) if (text) pdf.p(text);
  };

  pdf.centered("PROTOKOLL", 20, true);
  pdf.centered(`fört vid årsstämma i ${COMPANY_NAME}`, 12);
  pdf.centered(`Org.nr ${orgNr}`, 11);
  pdf.gap(10);
  pdf.p(`Datum: ${blank(form.agmDate, 12)}`);
  pdf.p(form.agmDigital ? "Plats: Stämman hölls helt digitalt." : `Ort: ${blank(form.agmPlace, 16)}`);
  pdf.p(`Räkenskapsår som behandlades: ${period.label}`);

  item("Stämmans öppnande och val av ordförande",
    `Stämman öppnades. Till ordförande vid stämman valdes ${blank(chair)}.`,
    secretary ? `Till protokollförare utsågs ${secretary}.` : "Ordföranden för själv protokollet.");

  item("Upprättande och godkännande av röstlängd", "Ordföranden upprättade följande förteckning över närvarande aktieägare, ombud och biträden:");
  const w = pdf.width;
  pdf.table(
    [{ width: w * 0.3 }, { width: w * 0.24 }, { width: w * 0.14, align: "right" }, { width: w * 0.14, align: "right" }, { width: w * 0.18, align: "right" }],
    (holders.length ? holders : [{ name: "_".repeat(20), proxy: "", shares: "", votes: "", shareClass: "" }]).map((h) => ({
      cells: [h.name.trim(), h.proxy.trim() || "–", h.shares.trim(), h.votes.trim(), h.shareClass.trim()],
    })),
    ["Aktieägare", "Ombud/biträde", "Aktier", "Röster", "Aktieslag"],
  );
  pdf.p("Stämman granskade och godkände förteckningen som röstlängd vid stämman.");

  item("Val av justerare", adjusters.length
    ? `Till att justera protokollet valdes ${adjusters.join(" och ")}.`
    : "Uppgift om justerare saknas. Komplettera protokollet före underskrift.");

  item("Prövning av om stämman blivit behörigen sammankallad", form.allSharesPresent
    ? "Det konstaterades att samtliga aktier i bolaget var företrädda på stämman och att samtliga aktieägare samtyckte till att stämman hölls. Stämman förklarades behörigen sammankallad."
    : "Det konstaterades att styrelsen skickat kallelsen på det sätt som anges i bolagsordningen och aktiebolagslagen. Kallelse har därmed skett i behörig ordning och stämman förklarades behörigen sammankallad.");

  item("Godkännande av dagordning", "Stämman godkände den föreslagna dagordningen.");

  item("Framläggande av årsredovisningen", `Årsredovisningen för räkenskapsåret ${period.label} lades fram.`);

  item("Fastställande av resultaträkning och balansräkning", "Stämman beslutade att fastställa resultaträkningen och balansräkningen så som de tagits in i årsredovisningen.");

  item("Dispositioner beträffande bolagets resultat");
  pdf.table(
    [{ width: w - 130 }, { width: 130, align: "right" }],
    [
      { cells: ["Balanserat resultat", formatKr(current["balanserat"] ?? 0)] },
      { cells: ["Årets resultat", formatKr(totals.aretsResultat)] },
      { cells: ["Summa", formatKr(available)], bold: true, ruleAbove: true },
    ],
    ["Resultat enligt årsredovisningen", "Kr"],
  );
  const rounding = current["oresavrundning"] ?? 0;
  if (rounding) pdf.p(`Årets resultat inkluderar öresavrundning med ${formatKr(rounding)} kr enligt årsredovisningen. Avrundningen påverkar inte bokförda belopp.`);
  pdf.keep(85);
  pdf.p(`Stämman beslutade att disponera bolagets resultat i enlighet med styrelsens förslag i förvaltningsberättelsen. Till förfogande stående medel, ${formatKr(available)} kr (balanserat resultat ${formatKr(current["balanserat"] ?? 0)} kr och årets resultat ${formatKr(totals.aretsResultat)} kr), disponeras så att ${dividend ? `${formatKr(dividend)} kr delas ut till aktieägarna och ` : ""}${formatKr(available - dividend)} kr överförs i ny räkning.`);

  item("Ansvarsfrihet", dischargeDecisionText(form, year),
    form.dischargeCeo && form.ceo.trim() ? `Verkställande direktör under räkenskapsåret: ${form.ceo.trim()}.` : "",
    form.dischargeAbstentions.trim());

  item("Arvoden", form.fees.trim() || "Inget arvode ska utgå till styrelsen.");

  item("Val av styrelse" + (form.auditor.trim() ? " och revisor" : ""),
    `Till styrelseledamot för tiden till slutet av nästa årsstämma valdes: ${blank(form.board)}.`,
    form.deputies.trim() ? `Till styrelsesuppleant valdes: ${form.deputies.trim()}.` : "",
    form.auditor.trim() ? `Till revisor valdes: ${form.auditor.trim()}.` : "Bolaget har ingen revisor och någon revisor valdes inte.");

  if (form.otherDecisions.trim()) item("Övriga beslut", form.otherDecisions.trim());

  item("Stämmans avslutande", "Samtliga beslut fattades enhälligt om inget annat anges ovan. Då inga ytterligare frågor förelåg förklarades stämman avslutad.");

  pdf.keep(150);
  pdf.gap(10);
  pdf.p("Vid protokollet / justeras:", { bold: true });
  if (secretary) pdf.signature(secretary, "Protokollförare");
  pdf.signature(chair, "Stämmans ordförande");
  for (const name of adjusters) pdf.signature(name, "Justerare");

  return pdf.save();
}
