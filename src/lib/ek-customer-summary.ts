/** Browser-safe: the voluntary summary the craftsman sends to the customer when the job is done. Never receipts or identity numbers. */
import { afterRot, formatKr, isApproved, priceLine, smsLink, withJobTerms, ROT_ESTIMATE_NOTE } from "./ek-jobs";
import { basisLabour, type EkBasisDoc } from "./ek-basis-pdf";
import { deliveryChannel, emailLink, type EkContact, type EkDelivery } from "./ek-delivery";
import { renderEkPdf, type EkPdfSection } from "./ek-quote-pdf";

export type EkSummaryDoc = Pick<EkBasisDoc, "job" | "changes" | "basis" | "hours" | "when">;
export const SUMMARY_NOT_INVOICE = "Det här är en sammanställning, inte en faktura. Fakturan skickas separat.";

/** What is left to pay after the preliminary deduction; null unless the agreement states ROT and the labour is known. */
export function summaryAfterRot(doc: Pick<EkSummaryDoc, "job" | "basis">): number | null {
  const labour = basisLabour(doc.basis);
  if (doc.job.rot_eligible !== true || labour == null || labour <= 0 || doc.basis.total == null) return null;
  return afterRot({ labour, total: doc.basis.total });
}

export function summarySections(doc: EkSummaryDoc): EkPdfSection[] {
  const { job, basis } = doc;
  const firm = [job.firm_name || "Hantverkaren", job.firm_org_nr ? `org.nr ${job.firm_org_nr}` : ""].filter(Boolean).join(", ");
  const approved = [{ label: "Avtal", item: job }, ...doc.changes.map((item, index) => ({ label: `Tillägg ${index + 1}`, item }))].filter(row => isApproved(row.item.status));
  const work = basis.hasRunning ? [
    `Arbetade timmar: ${doc.hours != null ? String(doc.hours).replace(".", ",") : "ej ifyllt"}${basis.labour != null && basis.hourlyRate != null ? ` × ${formatKr(basis.hourlyRate)} = ${formatKr(basis.labour)}` : ""}`,
    `Material: ${formatKr(basis.material)}`,
    ...(basis.materialMarkup != null && basis.markupPct ? [`Materialpåslag ${basis.markupPct} %: ${formatKr(basis.materialMarkup)}`] : []),
  ] : [];
  const toPay = summaryAfterRot(doc);
  return [
    { title: "Parter", text: [`Köpare: ${job.customer_name || "-"}`, `Säljare: ${firm}`, ...(job.address ? [`Adress där arbetet utförts: ${job.address}`] : [])].join("\n") },
    { title: "Överenskommet", text: approved.map(row => `${row.label}, godkänt ${doc.when(row.item.approved_at)}\n${row.item.description}\n${priceLine(withJobTerms(row.item, job))}`).join("\n\n") || "Inget är godkänt ännu." },
    ...(work.length ? [{ title: "Utfört arbete och material", text: work.join("\n") }] : []),
    { title: "Summa", text: [
      ...(basis.total != null ? [`Summa inkl. moms: ${formatKr(basis.total)}`] : []),
      ...(toPay != null ? [`Preliminärt att betala efter ROT-avdrag: ${formatKr(toPay)}`, ROT_ESTIMATE_NOTE, "Skatteverket beslutar om avdraget."] : []),
      ...(job.payment_days ? [`Betalningsvillkor enligt avtalet: ${job.payment_days} dagar.`] : []),
      SUMMARY_NOT_INVOICE,
    ].join("\n") },
  ];
}

export function buildEkSummaryPdf(doc: EkSummaryDoc): Promise<Blob> {
  return renderEkPdf({
    title: "Sammanställning av utfört arbete",
    subtitle: [doc.job.firm_name || "Hantverkaren", doc.job.customer_name, doc.job.address].filter(Boolean).join(" · "),
    ...(doc.job.firm_logo_data ? { logo: doc.job.firm_logo_data } : {}),
    sections: summarySections(doc),
  });
}

export type EkSummaryMessage = { firmName: string; customerName: string; address: string; total: number; toPay: number | null; changeCount: number };

/** Short enough for an SMS; the same text is used in the mail. */
export function summaryMessage(input: EkSummaryMessage): string {
  const first = input.customerName.trim().split(/\s+/)[0] ?? "";
  const from = input.firmName.trim() || "Din hantverkare";
  const included = input.changeCount === 0 ? "avtalet" : `avtalet och ${input.changeCount} ${input.changeCount === 1 ? "godkänt tillägg" : "godkända tillägg"}`;
  return [
    `Hej${first ? ` ${first}` : ""}!`,
    "",
    `Jobbet${input.address.trim() ? ` på ${input.address.trim().split(",")[0]}` : ""} är klart. Här är en sammanställning av det vi kommit överens om:`,
    "",
    `Summa inkl. moms: ${formatKr(input.total)}`,
    ...(input.toPay != null ? [`Preliminärt efter ROT-avdrag: ${formatKr(input.toPay)}`] : []),
    `I summan ingår ${included}.`,
    "",
    "Fakturan kommer separat.",
    "",
    "Vänliga hälsningar",
    from,
  ].join("\n");
}

/** Opens the craftsman's own SMS or mail program, as for the quote; nothing is sent by Entreprenadkoll. */
export function summaryDelivery(contact: EkContact, input: EkSummaryMessage, preferred?: EkDelivery) {
  const channel = deliveryChannel(contact, preferred);
  const text = summaryMessage(input);
  const subject = `Sammanställning av utfört arbete${input.address.trim() ? ` - ${input.address.trim()}` : ""}`;
  return { channel, text, href: channel === "email" ? emailLink(contact.customer_email ?? "", subject, text) : channel === "sms" ? smsLink(contact.customer_phone ?? "", text) : null };
}
export const summarySendLabel = (channel: EkDelivery) => channel === "email" ? "Skicka via e-post" : channel === "sms" ? "Skicka via SMS" : "Kopiera meddelande";
