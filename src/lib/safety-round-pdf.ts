import logoUrl from "@/assets/logo.jpeg";
import { groupItems, roundProgress, SAFETY_ROUND_DISCLAIMER } from "./safety-round";
import type { SafetyRoundReport } from "./safety-round.functions";

const A4: [number, number] = [595.28, 841.89];
const M = 42;
const when = (iso: string) => new Date(iso).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Skyddsrondsprotokoll, byggt i webbläsaren med Byggliggarens logga uppe till vänster. */
export async function createSafetyRoundPdf(report: SafetyRoundReport): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const { project, round, deviations } = report;
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.1, 0.1, 0.1), muted = rgb(0.42, 0.42, 0.42), rule = rgb(0.82, 0.82, 0.82);
  const green = rgb(0.13, 0.55, 0.27), red = rgb(0.78, 0.16, 0.16);
  const safe = (s: string) => [...(s ?? "")].map((c) => { try { font.encodeText(c); return c; } catch { return "?"; } }).join("");
  let page = doc.addPage(A4);
  let y = A4[1] - M;
  const width = A4[0] - 2 * M;
  const need = (h: number) => { if (y - h < M + 20) { page = doc.addPage(A4); y = A4[1] - M; } };
  const text = (s: string, x: number, size = 10, f = font, color = ink) => page.drawText(safe(s), { x, y, size, font: f, color });
  const wrap = (s: string, size: number, w: number, f = font) => {
    const lines: string[] = [];
    for (const block of safe(s).split("\n")) {
      let line = "";
      for (const word of block.split(/\s+/)) { const next = line ? `${line} ${word}` : word; if (f.widthOfTextAtSize(next, size) > w && line) { lines.push(line); line = word; } else line = next; }
      lines.push(line);
    }
    return lines;
  };
  const para = (s: string, x = M, size = 10, w = width, f = font, color = ink) => { for (const l of wrap(s, size, w, f)) { need(size + 4); text(l, x, size, f, color); y -= size + 4; } };
  const tick = (x: number, yy: number, s = 9, color = green) => {
    page.drawLine({ start: { x, y: yy + s * 0.45 }, end: { x: x + s * 0.38, y: yy + s * 0.08 }, thickness: 1.6, color });
    page.drawLine({ start: { x: x + s * 0.38, y: yy + s * 0.08 }, end: { x: x + s, y: yy + s * 0.9 }, thickness: 1.6, color });
  };
  const cross = (x: number, yy: number, s = 8) => {
    page.drawLine({ start: { x, y: yy }, end: { x: x + s, y: yy + s }, thickness: 1.5, color: red });
    page.drawLine({ start: { x, y: yy + s }, end: { x: x + s, y: yy }, thickness: 1.5, color: red });
  };
  const hr = () => { page.drawLine({ start: { x: M, y }, end: { x: M + width, y }, thickness: 0.5, color: rule }); };

  const logoRes = await fetch(logoUrl);
  if (!logoRes.ok) throw new Error("Loggan kunde inte hämtas till protokollet");
  const logo = await doc.embedJpg(await logoRes.arrayBuffer());
  const lw = 145, lh = (lw * logo.height) / logo.width;
  page.drawImage(logo, { x: M, y: y - lh, width: lw, height: lh });
  y -= lh + 22;

  text("SKYDDSRONDSPROTOKOLL", M, 10, bold, muted); y -= 20;
  text(project.name, M, 18, bold); y -= 18;
  const facts = [project.address ?? "", project.orgNr ? `Org.nr ${project.orgNr}` : ""].filter(Boolean).join("  ·  ");
  if (facts) { para(facts, M, 9, width, font, muted); }
  y -= 6;
  const rows: [string, string][] = [
    ["Skyddsrond", `Nr ${round.roundNo}`],
    ["Datum", round.date],
    ["Ansvarig", round.responsibleName || "Ej angivet"],
    ["Skyddsombud", round.repName || "Ej angivet"],
  ];
  for (const [k, v] of rows) { need(14); text(k, M, 10, bold); text(v, M + 110, 10); y -= 15; }
  if (round.participants.length) {
    need(14); text("Deltagare", M, 10, bold);
    const lines = round.participants.map((p) => [p.name, p.role, p.company].filter(Boolean).join(", "));
    for (const [i, l] of lines.entries()) { if (i) { need(14); } text(l, M + 110, 10); y -= 14; }
  }
  y -= 8;
  const p = roundProgress(round.items);
  need(30); hr(); y -= 16;
  text(`${p.total - p.na} kontrollerade punkter  ·  ${p.ok} utan anmärkning  ·  ${p.deviations} ${p.deviations === 1 ? "avvikelse" : "avvikelser"}  ·  ${p.na} ej aktuella`, M, 10, bold); y -= 20;

  for (const group of groupItems(round.items)) {
    need(34); text(group.category, M, 11, bold); y -= 15;
    for (const item of group.items) {
      const lines = wrap(item.label, 9.5, width - 110);
      need(lines.length * 13 + 2);
      if (item.status === "ok") tick(M + 2, y - 1);
      else if (item.status === "deviation") cross(M + 2, y - 1);
      else page.drawLine({ start: { x: M + 2, y: y + 3 }, end: { x: M + 10, y: y + 3 }, thickness: 1.2, color: muted });
      const status = item.status === "ok" ? "OK" : item.status === "deviation" ? "Avvikelse" : item.status === "na" ? "Ej aktuellt" : "Ej genomgången";
      lines.forEach((l, i) => { text(l, M + 18, 9.5); if (i === 0) text(status, M + width - 70, 9, item.status === "deviation" ? bold : font, item.status === "deviation" ? red : muted); y -= 13; });
    }
    y -= 6;
  }

  if (deviations.length) {
    need(40); hr(); y -= 18; text("Avvikelser och åtgärder", M, 12, bold); y -= 18;
    for (const [i, d] of deviations.entries()) {
      need(60);
      text(`${i + 1}. ${d.itemLabel}`, M, 10, bold); y -= 14;
      para(`Brist: ${d.description}`, M + 12, 9.5, width - 12);
      if (d.action) para(`Åtgärd: ${d.action}`, M + 12, 9.5, width - 12);
      para(`Ansvarig: ${d.responsible || "Ej angivet"}  ·  Klart senast: ${d.dueDate ?? "Ej angivet"}`, M + 12, 9.5, width - 12, font, muted);
      if (d.resolvedAt) { need(14); tick(M + 12, y - 1, 8); text(`Åtgärdad ${when(d.resolvedAt)}${d.resolvedName ? ` av ${d.resolvedName}` : ""}`, M + 26, 9.5, font, green); y -= 14; }
      else { need(14); text("Status: Öppen", M + 12, 9.5, bold, red); y -= 14; }
      if (d.photoUrl) {
        const res = await fetch(d.photoUrl);
        if (res.ok) {
          const img = await doc.embedJpg(await res.arrayBuffer());
          const scale = Math.min((width - 12) / img.width, 200 / img.height);
          need(img.height * scale + 10);
          page.drawImage(img, { x: M + 12, y: y - img.height * scale, width: img.width * scale, height: img.height * scale });
          y -= img.height * scale + 10;
        }
      }
      y -= 8;
    }
  }

  if (round.note) { need(40); hr(); y -= 18; text("Övrigt", M, 12, bold); y -= 16; para(round.note); }

  need(120); y -= 6; hr(); y -= 20;
  text("Godkännande", M, 12, bold); y -= 20;
  if (round.status === "signed" && round.signedAt) {
    page.drawRectangle({ x: M, y: y - 6, width: 16, height: 16, borderColor: green, borderWidth: 1.2 });
    tick(M + 3, y - 2, 10);
    text(`Godkänt av ${round.signedName ?? ""}`, M + 26, 11, bold); y -= 14;
    text([round.signedEmail, when(round.signedAt)].filter(Boolean).join("  ·  "), M + 26, 9, font, muted); y -= 20;
    page.drawRectangle({ x: M, y: y - 6, width: 16, height: 16, borderColor: round.repConfirmed ? green : rule, borderWidth: 1.2 });
    if (round.repConfirmed) tick(M + 3, y - 2, 10);
    text(round.repConfirmed ? `Skyddsombudet ${round.repName || ""} har deltagit och tagit del av protokollet`.replace("  ", " ") : "Skyddsombudets deltagande är inte bekräftat", M + 26, 10, font, round.repConfirmed ? ink : muted); y -= 22;
  } else { text("Utkast – protokollet är inte godkänt", M, 10, bold, red); y -= 22; }
  para(SAFETY_ROUND_DISCLAIMER, M, 8, width, font, muted);

  const pages = doc.getPages();
  pages.forEach((pg, i) => pg.drawText(safe(`Byggliggaren · Skyddsrondsprotokoll nr ${round.roundNo} · ${round.date} · sida ${i + 1} av ${pages.length} · utskrivet ${when(new Date().toISOString())}`), { x: M, y: 24, size: 7.5, font, color: muted }));
  return doc.save();
}
