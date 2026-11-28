import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { dayStatus, formatTemp, limitLabel, type SelfcheckLog, type SelfcheckPoint } from "@/lib/selfcheck";

type Project = { name: string; org_nr?: string | null; address?: string | null };
const A4: [number, number] = [595.28, 841.89];
const M = 42;
// Standardtypsnitten saknar vissa tecken; byt ut dem så att rapporten alltid går att skapa.
function safe(text: string) {
  return text.replace(/\u2212/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2022]/g, "?");
}
function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = []; let line = "";
  for (const word of safe(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}
function when(iso: string) {
  return new Date(iso).toLocaleString("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
}

/** Egenkontrollens underlag för en period: alla signerade kontroller samt avvikelser med åtgärd. */
export async function createSelfcheckPdf(input: { project: Project; from: string; to: string; today: string; points: SelfcheckPoint[]; logs: SelfcheckLog[] }) {
  const { project, from, to, today, points, logs } = input;
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const grey = rgb(0.4, 0.4, 0.4);
  let page: PDFPage = doc.addPage(A4);
  let y = A4[1] - M;
  const width = A4[0] - 2 * M;
  const text = (s: string, x: number, size = 9, f: PDFFont = font, color = rgb(0, 0, 0)) => page.drawText(safe(s), { x, y, size, font: f, color });
  const need = (h: number) => { if (y - h < M + 14) { page = doc.addPage(A4); y = A4[1] - M; return true; } return false; };

  text("EGENKONTROLL", M, 16, bold); y -= 20;
  text(project.name, M, 11, bold); y -= 14;
  const facts = [project.org_nr ? `Org.nr ${project.org_nr}` : "", project.address ?? ""].filter(Boolean).join("  ·  ");
  if (facts) { text(facts, M, 9, font, grey); y -= 12; }
  text(`Period ${from} – ${to}`, M, 9, font, grey); y -= 12;

  const names = new Map(points.map((p) => [p.id, p.name]));
  const sorted = [...logs].sort((a, b) => a.log_date.localeCompare(b.log_date) || a.signed_at.localeCompare(b.signed_at));
  let days = 0; let complete = 0;
  for (let d = new Date(`${from}T12:00:00Z`); d.toISOString().slice(0, 10) <= to && d.toISOString().slice(0, 10) <= today; d.setUTCDate(d.getUTCDate() + 1)) {
    const s = dayStatus(points, logs, d.toISOString().slice(0, 10));
    if (s.total > 0) { days++; if (s.status === "complete") complete++; }
  }
  const deviations = sorted.filter((l) => !l.ok);
  text(`${sorted.length} signerade ${sorted.length === 1 ? "kontroll" : "kontroller"}  ·  ${deviations.length} ${deviations.length === 1 ? "avvikelse" : "avvikelser"}  ·  alla dagliga kontroller gjorda ${complete} av ${days} dagar`, M, 9, font, grey);
  y -= 22;

  const cols = [M, M + 62, M + 232, M + 292, M + 372];
  const header = () => {
    ["Datum", "Kontrollpunkt", "Värde", "Gränsvärde", "Signerad av"].forEach((h, i) => text(h, cols[i]!, 8, bold));
    y -= 4; page.drawLine({ start: { x: M, y }, end: { x: M + width, y }, thickness: 0.5, color: grey }); y -= 11;
  };
  text("Signerade kontroller", M, 11, bold); y -= 16; header();
  if (!sorted.length) { text("Inga kontroller är signerade under perioden.", M, 9, font, grey); y -= 14; }
  for (const l of sorted) {
    const name = wrap(names.get(l.point_id) ?? "Borttagen punkt", font, 8.5, 164);
    const signer = wrap(`${l.signed_by_name}, ${when(l.signed_at)}`, font, 8, width - (cols[4]! - M));
    const rows = Math.max(name.length, signer.length);
    if (need(rows * 10 + 4)) header();
    const top = y;
    text(l.log_date, cols[0]!, 8.5);
    name.forEach((line, i) => { y = top - i * 10; text(line, cols[1]!, 8.5); });
    y = top;
    text(l.value != null ? formatTemp(l.value, { ascii: true }) : l.ok ? "Klart" : "Inte okej", cols[2]!, 8.5, l.ok ? font : bold, l.ok ? rgb(0, 0, 0) : rgb(0.75, 0.1, 0.1));
    text(limitLabel(l.limit_min, l.limit_max, { ascii: true }) || "–", cols[3]!, 8.5, font, grey);
    signer.forEach((line, i) => { y = top - i * 10; text(line, cols[4]!, 8); });
    y = top - rows * 10 - 3;
  }

  y -= 12; need(40);
  text("Avvikelser och åtgärder", M, 11, bold); y -= 16;
  if (!deviations.length) { text("Inga avvikelser under perioden.", M, 9, font, grey); y -= 14; }
  for (const l of deviations) {
    const head = `${l.log_date}  ${names.get(l.point_id) ?? "Borttagen punkt"}${l.value != null ? `  ${formatTemp(l.value, { ascii: true })}` : ""}${limitLabel(l.limit_min, l.limit_max) ? ` (gräns ${limitLabel(l.limit_min, l.limit_max, { ascii: true })})` : ""}`;
    const body = wrap(`Åtgärd: ${l.action ?? ""}${l.note ? `  Anteckning: ${l.note}` : ""}  –  ${l.signed_by_name}, ${when(l.signed_at)}`, font, 8.5, width);
    need(14 + body.length * 10);
    text(head, M, 9, bold); y -= 11;
    for (const line of body) { text(line, M, 8.5); y -= 10; }
    y -= 5;
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => p.drawText(safe(`Restaurangboken · Egenkontroll · skapad ${when(new Date().toISOString())} · sida ${i + 1} av ${pages.length}`), { x: M, y: 24, size: 7.5, font, color: grey }));
  return doc.save();
}
