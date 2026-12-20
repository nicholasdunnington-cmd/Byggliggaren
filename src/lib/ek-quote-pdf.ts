import { housingLines, priceLine, timeLine, type EkHousing, type EkPriced } from "./ek-jobs";

import termsAsset from "@/assets/hantverkarformularet-17.pdf.asset.json";
export const EK_TERMS_URL = termsAsset.url;

export type EkQuote = EkPriced & Partial<EkHousing> & { firm_name: string; firm_org_nr: string; firm_logo_data?: string; terms_version?: string; customer_name: string; customer_phone?: string; address: string; description: string; start_date?: string | null; end_date?: string | null; kind?: string };

type Section = { title: string; text: string };
const usesHf17 = (q: Pick<EkQuote, "terms_version">) => q.terms_version === "hf17";

/**
 * What applies to changes and payment. Only agreements made with Hantverkarformuläret 17 carry these, in the form's own
 * default wording, so older agreements never gain terms afterwards. An addition follows its agreement.
 */
export function quoteTerms(q: Pick<EkQuote, "terms_version" | "kind" | "price_model">): Section[] {
  if (!usesHf17(q) || q.kind === "tillagg") return [];
  return [
    { title: "G. Ändringar och tilläggsarbeten", text: `Ändringar och tilläggsarbeten avtalas skriftligen som tillägg till denna offert innan de utförs, med omfattning, pris och eventuell påverkan på tiden.${q.price_model === "lopande" ? " På löpande räkning debiteras de enligt samma timpris och materialvillkor som under D, om inget annat anges i tillägget." : ""}` },
    { title: "H. Betalning", text: "Om inget annat har avtalats gäller följande:\n- De arbeten som anges i fakturan ska vara utförda när fakturering sker.\n- Fakturan ska betalas inom en månad efter att beställaren mottagit den.\n- Om betalningen inte sker i rätt tid betalar beställaren dröjsmålsränta enligt räntelagen." },
  ];
}

/**
 * The quote follows the headings of Hantverkarformuläret 17 (A parties, B scope, D price, E ROT, F times, G changes, H payment).
 * Every line comes from the saved job; headings without information are left out and the official terms stay a separate document.
 */
export function quoteSections(q: EkQuote): Section[] {
  const addition = q.kind === "tillagg";
  const housing = housingLines({ ...q, housing_type: q.housing_type === "lagenhet" ? "lagenhet" : "villa" });
  const firm = [q.firm_name || "Din hantverkare", q.firm_org_nr ? `org.nr ${q.firm_org_nr}` : ""].filter(Boolean).join(", ");
  return [
    { title: "A. Parter", text: [`Beställare: ${q.customer_name || "-"}`, `Hantverkare: ${firm}`].join("\n") },
    { title: "B. Omfattning", text: [q.address ? `Adress där arbetet utförs: ${q.address}` : "", addition ? "Det här tillkommer:" : "Det här ska göras:", q.description].filter(Boolean).join("\n") },
    { title: "D. Pris", text: `${priceLine(q)}${/[.!?]$/.test(priceLine(q)) ? "" : "."}\nPriset anges utan eventuellt ROT-avdrag.` },
    ...(housing.length && !addition ? [{ title: "E. ROT-avdrag", text: ["Uppgifter för eventuellt ROT-avdrag:", ...housing, "ROT-avdrag räknas bara på arbetet, aldrig på material."].join("\n") }] : []),
    ...(timeLine(q) ? [{ title: "F. Tider", text: timeLine(q) }] : []),
    ...quoteTerms(q),
    ...(usesHf17(q) ? [{ title: "Allmänna bestämmelser", text: "För arbetet gäller de allmänna bestämmelserna till Hantverkarformuläret 17. De följer med som separat villkorsbilaga (PDF) via kundlänken." }] : []),
  ];
}

export type EkPdfSection = Section;
/** Photos are added last, one per page, already converted to JPEG by the caller. */
export type EkPdfDoc = { title: string; subtitle: string; logo?: string; sections: Section[]; photos?: { jpeg: Uint8Array; caption: string }[] };

/** The shared look of Entreprenadkoll's documents: optional logo, title, ruled sections and a page footer. */
export async function renderEkPdf(input: EkPdfDoc): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.09, 0.1, 0.11), muted = rgb(0.38, 0.4, 0.42);
  let page = doc.addPage([595.28, 841.89]), y = 790;
  const safe = (s: string) => Array.from(s).map(c => { if (c === "\n") return c; try { regular.encodeText(c); return c; } catch { return "?"; } }).join("");
  const write = (s: string, size = 10, strong = false) => {
    const font = strong ? bold : regular;
    for (const paragraph of safe(s).split("\n")) {
      let line = "";
      const draw = () => {
        if (y < 65) { page = doc.addPage([595.28, 841.89]); y = 790; }
        page.drawText(line, { x: 48, y, size, font, color: ink }); y -= size + 6; line = "";
      };
      for (const word of paragraph.split(" ")) {
        if (line && font.widthOfTextAtSize(`${line} ${word}`, size) > 499) draw();
        for (const char of `${line ? " " : ""}${word}`) { if (font.widthOfTextAtSize(line + char, size) > 499) draw(); line += char; }
      }
      draw();
    }
  };
  if (input.logo) {
    const logo = await doc.embedPng(input.logo);
    const scale = Math.min(180 / logo.width, 65 / logo.height);
    const h = logo.height * scale;
    page.drawImage(logo, { x: 48, y: y - h, width: logo.width * scale, height: h }); y -= h + 24;
  }
  write(input.title, 23, true); y -= 4;
  write(input.subtitle, 10);
  y -= 18;
  for (const section of input.sections) {
    if (y < 105) { page = doc.addPage([595.28, 841.89]); y = 790; }
    page.drawLine({ start: { x: 48, y: y + 16 }, end: { x: 547, y: y + 16 }, thickness: 0.6, color: rgb(0.82, 0.83, 0.84) });
    write(section.title, 11.5, true); y -= 3; write(section.text); y -= 14;
  }
  for (const photo of input.photos ?? []) {
    const image = await doc.embedJpg(photo.jpeg);
    page = doc.addPage([595.28, 841.89]);
    page.drawText(safe(photo.caption), { x: 48, y: 790, size: 11.5, font: bold, color: ink });
    const scale = Math.min(499 / image.width, 700 / image.height);
    page.drawImage(image, { x: 48, y: 770 - image.height * scale, width: image.width * scale, height: image.height * scale });
  }
  for (const [index, p] of doc.getPages().entries()) p.drawText(`Entreprenadkoll · ${index + 1} / ${doc.getPageCount()}`, { x: 48, y: 35, size: 8, font: regular, color: muted });
  doc.setTitle(input.title);
  return new Blob([await doc.save() as BlobPart], { type: "application/pdf" });
}

export function buildEkQuotePdf(q: EkQuote): Promise<Blob> {
  return renderEkPdf({
    title: q.kind === "tillagg" ? "Tillägg till offert" : "Offert",
    subtitle: [q.firm_name || "Din hantverkare", usesHf17(q) ? "Upprättad med utgångspunkt i Hantverkarformuläret 17" : ""].filter(Boolean).join(" · "),
    ...(q.firm_logo_data ? { logo: q.firm_logo_data } : {}),
    sections: quoteSections(q),
  });
}
