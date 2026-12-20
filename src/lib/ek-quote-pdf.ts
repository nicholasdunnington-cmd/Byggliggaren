import { housingLines, priceLine, timeLine, type EkHousing, type EkPriced } from "./ek-jobs";

import termsAsset from "@/assets/hantverkarformularet-17.pdf.asset.json";
export const EK_TERMS_URL = termsAsset.url;

export type EkQuote = EkPriced & Partial<EkHousing> & { firm_name: string; firm_org_nr: string; firm_logo_data?: string; terms_version?: string; customer_name: string; customer_phone?: string; address: string; description: string; start_date?: string | null; end_date?: string | null; kind?: string };

/** The same saved terms feed the owner's preview and the customer's PDF. No extra contractual terms are invented. */
export function quoteSections(q: EkQuote): { title: string; text: string }[] {
  return [
    { title: "Kund och arbetsplats", text: [q.customer_name, q.address, ...housingLines({ ...q, housing_type: q.housing_type === "lagenhet" ? "lagenhet" : "villa" })].filter(Boolean).join("\n") },
    { title: q.kind === "tillagg" ? "Det här tillkommer" : "Det här ska göras", text: q.description },
    ...(timeLine(q) ? [{ title: "Tidsram", text: timeLine(q) }] : []),
    { title: "Pris och material", text: priceLine(q) },
    ...(q.terms_version === "hf17" ? [{ title: "Tillhörande branschvillkor", text: "Allmänna bestämmelser till Hantverkarformuläret 17. Originaldokumentet finns separat via kundlänken. Originalets avtalsmall är inte ifylld; uppgifterna om detta jobb står i denna offert." }] : []),
  ];
}

export async function buildEkQuotePdf(q: EkQuote): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.09, 0.1, 0.11), muted = rgb(0.38, 0.4, 0.42);
  let page = doc.addPage([595.28, 841.89]), y = 790;
  const safe = (s: string) => Array.from(s).map(c => { if (c === "\n") return c; try { regular.encodeText(c); return c; } catch { return "?"; } }).join("");
  const write = (s: string, size = 11, strong = false) => {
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
  if (q.firm_logo_data) {
    const logo = await doc.embedPng(q.firm_logo_data);
    const scale = Math.min(180 / logo.width, 65 / logo.height);
    const h = logo.height * scale;
    page.drawImage(logo, { x: 48, y: y - h, width: logo.width * scale, height: h }); y -= h + 24;
  }
  write(q.kind === "tillagg" ? "Tillägg till offert" : "Offert / uppdragsbekräftelse", 23, true); y -= 12;
  write(q.firm_name || "Din hantverkare", 13, true);
  if (q.firm_org_nr) write(`Organisationsnummer: ${q.firm_org_nr}`, 10);
  y -= 22;
  for (const section of quoteSections(q)) {
    if (y < 130) { page = doc.addPage([595.28, 841.89]); y = 790; }
    write(section.title, 12, true); y -= 3; write(section.text); y -= 20;
  }
  for (const [index, p] of doc.getPages().entries()) p.drawText(`Entreprenadkoll · ${index + 1} / ${doc.getPageCount()}`, { x: 48, y: 35, size: 8, font: regular, color: muted });
  doc.setTitle("Offert / uppdragsbekräftelse");
  return new Blob([await doc.save() as BlobPart], { type: "application/pdf" });
}