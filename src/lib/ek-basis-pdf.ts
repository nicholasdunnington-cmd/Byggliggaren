/** Browser-safe: the invoice basis as a document for the craftsman's bookkeeping. Only what the customer approved counts. */
import { formatKr, housingLines, isApproved, maskPnr, priceLine, withJobTerms, type EkBasis, type EkHousing, type EkItem } from "./ek-jobs";
import { renderEkPdf, type EkPdfSection } from "./ek-quote-pdf";

export type EkBasisRot = { housing_type: string; property_designation: string; brf_org_nr: string; apartment_no: string; person1_pnr: string; person2_pnr: string | null; share1: number } | null;
export type EkBasisDoc = {
  job: EkItem & Partial<EkHousing> & { firm_name: string; firm_org_nr: string; firm_logo_data?: string; customer_name: string; address: string; approved_at: string | null; rot_eligible?: boolean | null; payment_days?: number | null; rot_subcontractor_used?: boolean | null };
  changes: (EkItem & { approved_at: string | null })[];
  basis: EkBasis;
  hours: number | null;
  rot: EkBasisRot;
  /** Personal identity numbers are written out only when the craftsman asks for it; otherwise the last four digits are hidden. */
  showPnr: boolean;
  receiptCount: number;
  /** Photos that could not be read into the document; they stay in the app. */
  receiptsMissing?: number;
  /** Formats an approval time for reading; given by the caller so the rules stay free of time-zone handling. */
  when: (iso: string | null) => string;
};

/** An unanswered question must never be presented as No. Includes staffing as well as subcontractors. */
export function rotSubcontractorLine(value: boolean | null | undefined): string {
  return `Underentreprenör eller bemanningsföretag anlitat: ${value === true ? "Ja" : value === false ? "Nej" : "ej angivet"}.`;
}

/** Labour including VAT, the only part ROT can apply to; null until the hours on running account are filled in. */
export function basisLabour(basis: EkBasis): number | null {
  const fixedLabour = basis.fixedTotal - basis.fixedMaterial - (basis.fixedOther ?? 0);
  return basis.hasRunning ? (basis.labour != null ? fixedLabour + basis.labour : null) : fixedLabour;
}

export function basisSections(doc: EkBasisDoc): EkPdfSection[] {
  const { job, basis, rot } = doc;
  const firm = [job.firm_name || "Hantverkaren", job.firm_org_nr ? `org.nr ${job.firm_org_nr}` : ""].filter(Boolean).join(", ");
  const housing = housingLines({ ...job, housing_type: job.housing_type === "lagenhet" ? "lagenhet" : "villa" });
  const approved = [{ label: "Avtal", item: job }, ...doc.changes.map((item, index) => ({ label: `Tillägg ${index + 1}`, item }))].filter(row => isApproved(row.item.status));
  const labour = basisLabour(basis);
  const work = basis.hasRunning ? [
    `Arbetade timmar: ${doc.hours != null ? String(doc.hours).replace(".", ",") : "ej ifyllt"}${basis.labour != null && basis.hourlyRate != null ? ` × ${formatKr(basis.hourlyRate)} = ${formatKr(basis.labour)}` : ""}`,
    `Material enligt inköpsunderlag: ${formatKr(basis.material)}`,
    basis.materialMarkup == null ? "Materialpåslag: olika påslag är godkända, räkna påslaget per del" : basis.markupPct ? `Materialpåslag ${basis.markupPct} %: ${formatKr(basis.materialMarkup)}` : "Materialpåslag: inget",
  ] : [];
  const sum = [
    ...(basis.fixedTotal > 0 ? [`Godkända fasta priser: ${formatKr(basis.fixedTotal)}${basis.fixedMaterial > 0 ? ` (varav arbete ${formatKr(basis.fixedTotal - basis.fixedMaterial - (basis.fixedOther ?? 0))} och material ${formatKr(basis.fixedMaterial)})` : ""}`] : []),
    ...((basis.fixedOther ?? 0) > 0 ? [`Övriga kostnader totalt (ej ROT): ${formatKr(basis.fixedOther)}`] : []),
    ...(labour != null ? [`Arbete totalt: ${formatKr(labour)}`] : []),
    basis.total != null ? `Summa inkl. moms: ${formatKr(basis.total)}` : basis.labour == null ? "Summa: arbetade timmar är inte ifyllda" : "Summa: räkna materialpåslaget per del",
    "Alla belopp är inklusive moms.",
    ...(job.payment_days ? [`Betalningsvillkor enligt avtalet: ${job.payment_days} dagar.`] : []),
  ];
  const pnr = (value: string) => doc.showPnr ? value : maskPnr(value);
  return [
    { title: "Parter", text: [`Beställare: ${job.customer_name || "-"}`, `Hantverkare: ${firm}`, ...(job.address ? [`Adress där arbetet utförts: ${job.address}`] : []), ...housing].join("\n") },
    { title: "Godkänt av kunden", text: approved.map(row => `${row.label}, godkänt ${doc.when(row.item.approved_at)}\n${row.item.description}\n${priceLine(withJobTerms(row.item, job))}`).join("\n\n") || "Inget är godkänt ännu." },
    ...(work.length ? [{ title: "Utfört arbete och material", text: work.join("\n") }] : []),
    { title: "Summa", text: sum.join("\n") },
    { title: "ROT-avdrag", text: job.rot_eligible === false ? "Jobbet är angett utan ROT-avdrag i avtalet." : rot ? [
      rot.housing_type === "villa" ? `Fastighetsbeteckning: ${rot.property_designation}` : `Bostadsrätt: föreningens org.nr ${rot.brf_org_nr}, lägenhetsnummer ${rot.apartment_no}`,
      `Person 1${rot.person2_pnr ? `, ${rot.share1} %` : ""}: ${pnr(rot.person1_pnr)}`,
      ...(rot.person2_pnr ? [`Person 2, ${100 - rot.share1} %: ${pnr(rot.person2_pnr)}`] : []),
      "ROT räknas bara på arbetet, aldrig på material eller påslag.",
    ].join("\n") : "Kunden har inte lämnat några ROT-uppgifter." },
    ...(job.rot_eligible !== false ? [{ title: "Uppgift inför ROT-ansökan", text: rotSubcontractorLine(job.rot_subcontractor_used) }] : []),
    ...(doc.receiptCount > 0 || doc.receiptsMissing ? [{ title: "Kvitton och inköpsunderlag", text: [
      ...(job.rot_eligible !== false ? [{ title: "Uppgift inför ROT-ansökan", text: rotSubcontractorLine(job.rot_subcontractor_used) }] : []),
    ...(doc.receiptCount > 0 ? [`${doc.receiptCount} ${doc.receiptCount === 1 ? "foto följer" : "foton följer"} på nästa sida.`] : []),
      ...(doc.receiptsMissing ? [`${doc.receiptsMissing} ${doc.receiptsMissing === 1 ? "foto kunde" : "foton kunde"} inte läggas in här och finns kvar i Entreprenadkoll.`] : []),
    ].join("\n") }] : []),
  ];
}

export function buildEkBasisPdf(doc: EkBasisDoc, photos: Uint8Array[]): Promise<Blob> {
  return renderEkPdf({
    title: "Fakturaunderlag",
    subtitle: [doc.job.firm_name || "Hantverkaren", doc.job.customer_name, doc.job.address].filter(Boolean).join(" · "),
    ...(doc.job.firm_logo_data ? { logo: doc.job.firm_logo_data } : {}),
    sections: basisSections({ ...doc, receiptCount: photos.length, receiptsMissing: Math.max(0, doc.receiptCount - photos.length) }),
    photos: photos.map((jpeg, index) => ({ jpeg, caption: `Kvitto ${index + 1} av ${photos.length}` })),
  });
}
