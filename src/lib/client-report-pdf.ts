import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { ClientReport } from "./client-report";

export type ClientReportMeta = { projectName: string; address: string; byggherre: string; huvudentreprenor: string; from: string; to: string; preliminary: boolean };

const fmt = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export async function buildClientReportPdf(report: ClientReport, meta: ClientReportMeta): Promise<Blob> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.1, 0.1, 0.12), muted = rgb(0.42, 0.42, 0.45), line = rgb(0.85, 0.85, 0.87);
  const W = 595, H = 842, M = 48;
  let page = doc.addPage([W, H]);
  let y = H - M;
  const text = (s: string, x: number, size = 10, f = font, color = ink) => page.drawText(s, { x, y, size, font: f, color });
  const fit = (s: string, max: number, size = 10) => { let t = s; while (t.length > 1 && font.widthOfTextAtSize(t, size) > max) t = t.slice(0, -1); return t === s ? s : t.slice(0, -1) + "…"; };
  const right = (s: string, xr: number, size = 10, f = font) => page.drawText(s, { x: xr - f.widthOfTextAtSize(s, size), y, size, font: f, color: ink });

  text("Närvarosammanställning", M, 20, bold); y -= 22;
  text(`Period ${meta.from} – ${meta.to}`, M, 11, font, muted); y -= 26;
  for (const [k, v] of [["Projekt", meta.projectName], ["Adress", meta.address], ["Byggherre", meta.byggherre], ["Huvudentreprenör", meta.huvudentreprenor]] as const) {
    if (!v) continue;
    text(k, M, 10, font, muted); text(fit(v, W - M * 2 - 120), M + 120, 10); y -= 15;
  }
  y -= 12;
  const stats: [string, string][] = [["Företag", String(report.companies)], ["Personer", String(report.people)], ["Persondagar", String(report.personDays)], ["Timmar", fmt(report.hours)]];
  const bw = (W - M * 2) / 4;
  stats.forEach(([k, v], i) => { const x = M + i * bw; page.drawText(v, { x, y, size: 16, font: bold, color: ink }); page.drawText(k, { x, y: y - 14, size: 9, font, color: muted }); });
  y -= 42;
  const cols = { company: M, org: M + 230, people: W - M - 150, days: W - M - 80, hours: W - M };
  const header = () => { text("Företag", cols.company, 9, bold, muted); text("Org.nr", cols.org, 9, bold, muted); right("Personer", cols.people, 9, bold); right("Dagar", cols.days, 9, bold); right("Timmar", cols.hours, 9, bold); y -= 8; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: line }); y -= 14; };
  header();
  for (const r of report.rows) {
    if (y < M + 60) { page = doc.addPage([W, H]); y = H - M; header(); }
    text(fit(r.company, 220), cols.company); text(r.orgNr || "–", cols.org, 10, font, muted);
    right(String(r.people), cols.people); right(String(r.days), cols.days); right(fmt(r.hours), cols.hours);
    y -= 18;
  }
  y -= 4; page.drawLine({ start: { x: M, y: y + 10 }, end: { x: W - M, y: y + 10 }, thickness: 0.6, color: line });
  text("Totalt", cols.company, 10, bold); right(fmt(report.hours), cols.hours, 10, bold); y -= 28;
  const notes = [
    "Timmar beräknas från in- och utstämplingar i den elektroniska personalliggaren. Pass utan utstämpling ingår inte.",
    "Dagar = antal kalenderdagar då företaget haft minst en person incheckad.",
  ];
  if (meta.preliminary) notes.unshift("Preliminär: det finns avvikande pass under perioden som ännu inte granskats.");
  for (const n of notes) { if (y < M) { page = doc.addPage([W, H]); y = H - M; } text(fit(n, W - M * 2, 8.5), M, 8.5, font, muted); y -= 12; }
  page.drawText(`Skapad ${new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" })} · Byggliggaren`, { x: M, y: M - 20, size: 8, font, color: muted });
  const bytes = await doc.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
