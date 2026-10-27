import type { DayAggregate, HourAggregate } from "./aggregate-attendance";

export type AggregatePdfData = {
  projectName: string;
  from: string;
  to: string;
  blocked: boolean;
  days: DayAggregate[];
  hours: HourAggregate[];
};

/** Only anonymized aggregates enter the document renderer. */
export async function buildAggregatePdf(data: AggregatePdfData, mode: "day" | "hour"): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.12, 0.12, 0.12);
  const muted = rgb(0.4, 0.4, 0.4);
  const rule = rgb(0.8, 0.8, 0.8);
  const margin = 40;
  const width = 515;
  let page = doc.addPage([595.28, 841.89]);
  let y = 802;
  // Standard PDF fonts cover Swedish; unsupported symbols must not abort an export.
  const safe = (value: string) => Array.from(value).map(c => {
    try { font.encodeText(c); return c; } catch { return "?"; }
  }).join("");
  const write = (value: string, size = 10, strong = false) => {
    const f = strong ? bold : font;
    for (const paragraph of safe(value).split("\n")) {
      let line = "";
      for (const word of paragraph.split(" ")) {
        for (const char of `${line ? " " : ""}${word}`) {
          if (f.widthOfTextAtSize(line + char, size) > width) {
            ensure(size + 5);
            page.drawText(line, { x: margin, y, size, font: f, color: ink });
            y -= size + 5;
            line = "";
          }
          line += char;
        }
      }
      ensure(size + 5);
      page.drawText(line, { x: margin, y, size, font: f, color: ink });
      y -= size + 5;
    }
  };
  const ensure = (height: number) => {
    if (y - height >= 48) return;
    page = doc.addPage([595.28, 841.89]);
    y = 802;
    page.drawText("Samlad rapport – fortsättning", { x: margin, y, size: 11, font: bold, color: ink });
    y -= 24;
  };
  doc.setTitle(`Samlad rapport per ${mode === "day" ? "dag" : "timme"}`);
  write(`Samlad rapport per ${mode === "day" ? "dag" : "timme"}`, 18, true);
  write(data.projectName, 12, true);
  write(`Period: ${data.from} – ${data.to}. Tider i Europe/Stockholm.`, 9);
  write("Utan namn eller personnummer. Endast avslutade pass utan olösta avvikelser ingår.", 9);
  if (data.blocked) write("PRELIMINÄR: Olösta avvikande pass är inte medräknade. Rapporten är ofullständig.", 10, true);
  y -= 12;
  const fmt = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (mode === "day") {
    write(`Arbetsdagar: ${data.days.length} · Totala timmar: ${fmt(data.days.reduce((sum, day) => sum + day.hours, 0))}`, 10, true);
    y -= 8;
    for (const day of data.days) {
      ensure(70);
      write(day.date, 12, true);
      write(`Personer: ${day.persons} · Max samtidigt: ${day.peak} · Timmar: ${fmt(day.hours)}`);
      for (const [company, persons] of Object.entries(day.byCompany)) write(`${company}: ${persons} personer`, 9);
      y -= 7;
    }
  } else {
    let date = "";
    for (const hour of data.hours) {
      if (date !== hour.date) { ensure(60); y -= 8; write(hour.date, 12, true); date = hour.date; }
      write(`${String(hour.hour).padStart(2, "0")}:00–${String(hour.hour + 1).padStart(2, "0")}:00     ${hour.present} personer på plats`);
    }
  }
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: margin, y: 34 }, end: { x: margin + width, y: 34 }, color: rule, thickness: 0.5 });
    p.drawText(`Samlad rapport · Sida ${i + 1} av ${pages.length}`, { x: margin, y: 20, font, size: 8, color: muted });
  });
  const bytes = await doc.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

/** Called synchronously by a click once the document is ready, including on iOS. */
export async function deliverAggregatePdf(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (error) { if ((error as DOMException).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}