import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";

/** Browser-safe: QR-skylten som A4-PDF, så att appen kan lämna den till telefonens delningsruta (utskrift, AirDrop, Filer). */
export type QrSignInput = {
  name: string;
  address?: string | null;
  skvId?: string | null;
  url: string;
  qrPng: Uint8Array;
  /** Loggan (JPEG) ovanför koden och, om projektet har logga i koden, i kodens mitt. */
  logoJpg?: Uint8Array;
  logoInQr?: boolean;
  footer: string;
};

const MM = 72 / 25.4;

/** Standardtypsnittet klarar västeuropeiska tecken; övriga tas bort i stället för att stoppa utskriften. */
export function pdfSafeText(text: string) {
  return Array.from(text).filter((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    return (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff);
  }).join("");
}

function wrap(text: string, font: PDFFont, size: number, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > max) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function createQrSignPdf(input: QrSignInput) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const black = rgb(0, 0, 0);
  const { width, height } = page.getSize();
  const frame = 10 * MM;
  const inner = width - 2 * frame - 12 * MM;
  page.drawRectangle({ x: frame, y: frame, width: width - 2 * frame, height: height - 2 * frame, borderColor: black, borderWidth: 2 });

  let y = height - frame - 8 * MM;
  const centered = (text: string, font: PDFFont, size: number, gap: number) => {
    for (const line of wrap(pdfSafeText(text), font, size, inner)) {
      y -= size;
      page.drawText(line, { x: (width - font.widthOfTextAtSize(line, size)) / 2, y, font, size, color: black });
      y -= gap;
    }
  };

  let titleSize = 28;
  while (titleSize > 16 && wrap(pdfSafeText(input.name), bold, titleSize, inner).length > 2) titleSize -= 2;
  centered(input.name, bold, titleSize, 4);
  if (input.address?.trim()) centered(input.address.trim(), regular, 14, 3);
  if (input.skvId?.trim()) centered(`Byggarbetsplats-ID (Skatteverket): ${input.skvId.trim()}`, bold, 14, 3);

  const logo = input.logoJpg ? await doc.embedJpg(input.logoJpg) : null;
  y -= 8 * MM;
  if (logo) {
    const h = 18 * MM;
    const w = (logo.width / logo.height) * h;
    y -= h;
    page.drawImage(logo, { x: (width - w) / 2, y, width: w, height: h });
    y -= 4 * MM;
  }
  const caption = "E L E K T R O N I S K     P E R S O N A L L I G G A R E";
  y -= 10;
  page.drawText(caption, { x: (width - regular.widthOfTextAtSize(caption, 10)) / 2, y, font: regular, size: 10, color: black });
  y -= 4 * MM;

  const qr = await doc.embedPng(input.qrPng);
  const side = 100 * MM;
  const pad = 4 * MM;
  y -= side + 2 * pad;
  const boxX = (width - side) / 2 - pad;
  page.drawRectangle({ x: boxX, y, width: side + 2 * pad, height: side + 2 * pad, borderColor: black, borderWidth: 1 });
  page.drawImage(qr, { x: boxX + pad, y: y + pad, width: side, height: side });
  if (logo && input.logoInQr) {
    const w = side * 0.26;
    const h = (logo.height / logo.width) * w;
    const cx = width / 2;
    const cy = y + pad + side / 2;
    page.drawRectangle({ x: cx - w / 2 - 4, y: cy - h / 2 - 4, width: w + 8, height: h + 8, color: rgb(1, 1, 1) });
    page.drawImage(logo, { x: cx - w / 2, y: cy - h / 2, width: w, height: h });
  }
  y -= 4 * MM;
  centered("Skanna för in-/utcheckning", bold, 20, 3 * MM);
  centered(input.url, regular, 10, 0);

  const footer = pdfSafeText(input.footer);
  const footY = frame + 6 * MM;
  page.drawLine({ start: { x: frame + 6 * MM, y: footY + 14 }, end: { x: width - frame - 6 * MM, y: footY + 14 }, color: black, thickness: 0.75 });
  page.drawText(footer, { x: (width - regular.widthOfTextAtSize(footer, 9)) / 2, y: footY, font: regular, size: 9, color: black });
  return doc.save();
}
