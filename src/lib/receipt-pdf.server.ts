import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { CONSTRUCTION_ADDON_NAME } from "./construction-addon";
import restaurantWordmark from "@/assets/restaurangboken-wordmark.jpg.asset.json";

const VAT_RATE = 0.25; // 25% moms
const COMPANY_NAME = "Valverick AB";
const COMPANY_ORG = "559573-1869";
const COMPANY_VAT = "SE559573186901";
const COMPANY_CONTACT = "info@byggliggaren.com";
const COMPANY_WEB = "byggliggaren.com";

function fmtSek(amountOren: number) {
  return new Intl.NumberFormat("sv-SE", {
    style: "currency",
    currency: "SEK",
    minimumFractionDigits: 2,
  }).format(amountOren / 100);
}

function fmtDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("sv-SE");
}

export interface ReceiptRow {
  id: string;
  amount: number | string | null;
  created_at: string;
  project_name?: string | null;
  period_start?: string | null;
  period_end?: string | null;
  stripe_invoice_id?: string | null;
  receipt_number?: string | null;
  /** Del av beloppet (inkl. moms) som gäller tillägget, när det betalats på samma faktura. */
  addon_amount?: number | string | null;
}

export interface ProjectRow {
  byggherre?: string | null;
  huvudentreprenor?: string | null;
  address?: string | null;
  city?: string | null;
  org_nr?: string | null;
}

/**
 * Renders the Byggliggaren receipt/invoice PDF.
 * Shared by the authenticated download server function and the
 * activation webhook (which stores the PDF and links it from the email).
 */
export async function buildReceiptPdf(
  receipt: ReceiptRow,
  project: ProjectRow | null,
  origin?: string | null,
  brand: "byggliggaren" | "pizza" | "personalloggen" = "byggliggaren",
): Promise<{ bytes: Uint8Array; filename: string; receiptNumber: string }> {
  // Stored amount is what the customer actually paid (gross, incl. 25% moms)
  // from 2026-08-01 onwards. Older receipts stored the net amount.
  const storedOren = Number(receipt.amount) || 0;
  const paidGross = new Date(receipt.created_at).getTime() >= Date.UTC(2026, 7, 1);
  const grossOren =
    paidGross || storedOren >= 31125 ? storedOren : Math.round(storedOren * (1 + VAT_RATE));
  const netOren = Math.round(grossOren / (1 + VAT_RATE));
  const vatOren = grossOren - netOren;
  const totalOren = grossOren;

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const muted = rgb(0.45, 0.45, 0.48);
  const text = rgb(0.1, 0.1, 0.12);
  const line = rgb(0.85, 0.85, 0.88);
  const margin = 50;
  let y = height - margin;

  const isPizza = brand === "pizza";
  const isLoggen = brand === "personalloggen";
  const contact = isLoggen ? "info@restaurangboken.se" : isPizza ? "info@pizzaregistret.se" : COMPANY_CONTACT;
  const web = isLoggen ? "restaurangboken.se" : isPizza ? "pizzaregistret.se" : COMPANY_WEB;
  // Logo
  if (isLoggen) {
    const assetOrigin = "https://restaurangboken.se";
    const wordmarkRes = await fetch(new URL(restaurantWordmark.url, assetOrigin));
    if (!wordmarkRes.ok) throw new Error("Restaurangbokens fakturalogga kunde inte hämtas");
    const wordmark = await pdf.embedJpg(new Uint8Array(await wordmarkRes.arrayBuffer()));
    page.drawRectangle({ x: margin, y: y - 52, width: 260, height: 52, color: rgb(0, 0, 0) });
    const wordmarkWidth = 248;
    const wordmarkHeight = wordmarkWidth * wordmark.height / wordmark.width;
    page.drawImage(wordmark, { x: margin + 6, y: y - 26 - wordmarkHeight / 2, width: wordmarkWidth, height: wordmarkHeight });
  } else if (origin && isPizza) {
    try {
      const logoRes = await fetch(`${origin}/pizza-icon-192.png`);
      if (logoRes.ok) {
        const img = await pdf.embedPng(new Uint8Array(await logoRes.arrayBuffer()));
        page.drawImage(img, { x: margin, y: y - 48, width: 48, height: 48 });
      }
    } catch (e) {
      console.error("Logo embed failed", e);
    }
    page.drawText("Pizzaregistret", { x: margin + 58, y: y - 22, size: 16, font: fontBold, color: rgb(0.11, 0.3, 0.2) });
    page.drawText("Personalliggare för Pizzeria", { x: margin + 58, y: y - 38, size: 9, font, color: muted });
  } else if (origin) {
    try {
      const logoRes = await fetch(`${origin}/logo.jpeg`);
      if (logoRes.ok) {
        const bytes = new Uint8Array(await logoRes.arrayBuffer());
        const img = await pdf.embedJpg(bytes);
        const scale = 56 / img.height;
        page.drawImage(img, { x: margin, y: y - 56, width: img.width * scale, height: 56 });
      }
    } catch (e) {
      console.error("Logo embed failed", e);
    }
  }

  const rightX = width - margin;
  const drawRight = (
    s: string,
    yy: number,
    opts: { bold?: boolean; size?: number; color?: ReturnType<typeof rgb> } = {},
  ) => {
    const f = opts.bold ? fontBold : font;
    const size = opts.size ?? 9;
    const w = f.widthOfTextAtSize(s, size);
    page.drawText(s, { x: rightX - w, y: yy, size, font: f, color: opts.color ?? text });
  };
  drawRight(COMPANY_NAME, y - 8, { bold: true, size: 12 });
  drawRight(`Org.nr: ${COMPANY_ORG}`, y - 22, { size: 9, color: muted });
  drawRight(`VAT: ${COMPANY_VAT}`, y - 34, { size: 9, color: muted });
  drawRight(web, y - 46, { size: 9, color: muted });
  drawRight(contact, y - 58, { size: 9, color: muted });

  y -= 80;

  page.drawText("Kvitto", { x: margin, y, size: 22, font: fontBold, color: text });
  y -= 28;

  const drawLabelValue = (label: string, value: string, yy: number) => {
    page.drawText(label, { x: margin, y: yy, size: 9, font, color: muted });
    page.drawText(value, { x: margin + 110, y: yy, size: 10, font: fontBold, color: text });
  };
  const receiptNumber = receipt.receipt_number || String(receipt.id).slice(0, 8).toUpperCase();
  drawLabelValue("Kvittonummer", receiptNumber, y);
  y -= 14;
  drawLabelValue("Datum", fmtDate(receipt.created_at), y);
  y -= 14;
  if (project?.huvudentreprenor) {
    drawLabelValue("Entreprenör", String(project.huvudentreprenor), y);
    y -= 14;
  }
  drawLabelValue("Betalmetod", "Kort (Stripe)", y);
  y -= 28;

  // Kund
  const rawAddress = String(project?.address ?? "").trim();
  const postalMatch = rawAddress.match(/\b(\d{3}\s?\d{2})\b/);
  const postal = postalMatch
    ? postalMatch[1].replace(/\s/g, "").replace(/^(\d{3})(\d{2})$/, "$1 $2")
    : "";
  const street = (postalMatch ? rawAddress.replace(postalMatch[0], "") : rawAddress)
    .replace(/[,\s]+$/, "")
    .trim();
  const cityLine = [postal, String(project?.city ?? "").trim()].filter(Boolean).join(" ");
  const companyName =
    String(project?.huvudentreprenor ?? "").trim() ||
    String(project?.byggherre ?? "").trim();
  const customerName =
    companyName || String(receipt.project_name ?? "").trim();

  page.drawText("Kund", { x: margin, y, size: 10, font: fontBold, color: muted });
  y -= 15;
  if (companyName && String(receipt.project_name ?? "").trim()) {
    // Företagsnamn först, projektnamn som referensrad under
    for (const row of [companyName, `${isPizza || isLoggen ? "Verksamhet" : "Projekt"}: ${String(receipt.project_name).trim()}`]) {
      page.drawText(row, { x: margin, y, size: 10, font, color: text });
      y -= 13;
    }
  } else {
    page.drawText(customerName, { x: margin, y, size: 10, font, color: text });
    y -= 13;
  }
  if (project?.org_nr) {
    page.drawText(`Org.nr: ${String(project.org_nr)}`, {
      x: margin,
      y,
      size: 10,
      font,
      color: text,
    });
    y -= 13;
  }
  for (const row of [street, cityLine]) {
    if (!row) continue;
    page.drawText(row, { x: margin, y, size: 10, font, color: text });
    y -= 13;
  }
  y -= 14;

  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 0.7,
    color: line,
  });
  y -= 22;

  const cols = { desc: margin, qty: 320, total: width - margin };
  page.drawText("Beskrivning", { x: cols.desc, y, size: 9, font: fontBold, color: muted });
  page.drawText("Period", { x: cols.qty, y, size: 9, font: fontBold, color: muted });
  const headTotal = "Belopp (exkl. moms)";
  const headTotalW = fontBold.widthOfTextAtSize(headTotal, 9);
  page.drawText(headTotal, {
    x: cols.total - headTotalW,
    y,
    size: 9,
    font: fontBold,
    color: muted,
  });
  y -= 8;
  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 0.5,
    color: line,
  });
  y -= 16;

  const desc = `${isPizza || isLoggen ? "Aktiv verksamhet" : "Aktivt projekt"} – ${receipt.project_name || ""}`.trim();
  page.drawText(desc, { x: cols.desc, y, size: 10, font, color: text });
  const periodStr =
    receipt.period_start && receipt.period_end
      ? `${fmtDate(receipt.period_start)} – ${fmtDate(receipt.period_end)}`
      : "—";
  page.drawText(periodStr, { x: cols.qty, y, size: 10, font, color: text });
  const addonGross = Math.min(Math.max(Number(receipt.addon_amount) || 0, 0), grossOren);
  const addonNet = Math.round(addonGross / (1 + VAT_RATE));
  const netStr = fmtSek(netOren - addonNet);
  const netW = font.widthOfTextAtSize(netStr, 10);
  page.drawText(netStr, { x: cols.total - netW, y, size: 10, font, color: text });
  if (addonNet > 0) {
    // Tillägget betalas på samma faktura men redovisas som egen rad.
    y -= 16;
    page.drawText(`Tillägg – ${CONSTRUCTION_ADDON_NAME}`, { x: cols.desc, y, size: 10, font, color: text });
    page.drawText(periodStr, { x: cols.qty, y, size: 10, font, color: text });
    const addonStr = fmtSek(addonNet);
    page.drawText(addonStr, { x: cols.total - font.widthOfTextAtSize(addonStr, 10), y, size: 10, font, color: text });
  }
  y -= 26;

  page.drawLine({
    start: { x: margin + 280, y: y + 8 },
    end: { x: width - margin, y: y + 8 },
    thickness: 0.5,
    color: line,
  });
  const drawTotalRow = (label: string, value: string, yy: number, bold = false) => {
    const f = bold ? fontBold : font;
    const size = bold ? 12 : 10;
    page.drawText(label, { x: margin + 300, y: yy, size, font: f, color: bold ? text : muted });
    const w = f.widthOfTextAtSize(value, size);
    page.drawText(value, { x: width - margin - w, y: yy, size, font: f, color: text });
  };
  drawTotalRow("Netto", fmtSek(netOren), y);
  y -= 16;
  drawTotalRow("Moms 25%", fmtSek(vatOren), y);
  y -= 14;
  page.drawLine({
    start: { x: margin + 280, y: y + 4 },
    end: { x: width - margin, y: y + 4 },
    thickness: 0.7,
    color: line,
  });
  y -= 14;
  drawTotalRow("Att betala", fmtSek(totalOren), y, true);
  y -= 30;

  page.drawRectangle({ x: margin, y: y - 6, width: 70, height: 22, color: rgb(0.86, 0.96, 0.88) });
  page.drawText("BETALD", {
    x: margin + 10,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.1, 0.4, 0.18),
  });
  y -= 50;

  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 0.5,
    color: line,
  });
  y -= 16;
  page.drawText(`${COMPANY_NAME} · Org.nr ${COMPANY_ORG} · Momsreg.nr ${COMPANY_VAT}`, {
    x: margin,
    y,
    size: 8,
    font,
    color: muted,
  });
  y -= 12;
  page.drawText("Tack för ditt köp!", { x: margin, y, size: 8, font, color: muted });

  const bytes = await pdf.save();
  return { bytes, filename: `kvitto-${receiptNumber}.pdf`, receiptNumber };
}
