export type SafetyPlanReportRow = { employee_name: string; company_name: string; document_filename: string; document_version: string; accepted_at: string };
export type SafetyPlanReportData = { projectName: string; address: string; filename: string; version: string; required: boolean; rows: SafetyPlanReportRow[] };

const stamp = (iso: string) => new Date(iso).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Report for Arbetsmiljöverket inspections: who acknowledged which plan version, and when. */
export async function buildSafetyPlanReportPdf(data: SafetyPlanReportData): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.12, 0.12, 0.12), muted = rgb(0.4, 0.4, 0.4), rule = rgb(0.8, 0.8, 0.8);
  const safe = (v: string) => Array.from(v || "").map((c) => { try { font.encodeText(c); return c; } catch { return "?"; } }).join("");
  const fit = (v: string, w: number, size: number) => { let s = safe(v); while (s && font.widthOfTextAtSize(s, size) > w) s = s.slice(0, -1); return s; };
  let page = doc.addPage([595.28, 841.89]);
  let y = 800;
  const text = (v: string, x: number, size = 10, f = font, color = ink) => page.drawText(safe(v), { x, y, size, font: f, color });
  const header = () => {
    text("Namn", 40, 9, bold); text("Företag", 200, 9, bold); text("Planversion", 350, 9, bold); text("Godkänt", 455, 9, bold);
    y -= 6; page.drawLine({ start: { x: 40, y }, end: { x: 555, y }, thickness: 0.5, color: rule }); y -= 14;
  };
  text("Godkännanden av arbetsmiljöplan", 40, 16, bold); y -= 24;
  text(`Projekt: ${data.projectName}`, 40); y -= 14;
  if (data.address) { text(`Adress: ${data.address}`, 40); y -= 14; }
  text(`Gällande plan: ${data.filename || "Ingen plan uppladdad"}`, 40); y -= 14;
  text(`Krav på godkännande före incheckning: ${data.required ? "Ja" : "Nej"}`, 40); y -= 14;
  const current = data.rows.filter((r) => r.document_version === data.version).length;
  text(`Godkännanden av gällande plan: ${current} · totalt inklusive tidigare versioner: ${data.rows.length}`, 40); y -= 14;
  text(`Utskriven: ${stamp(new Date().toISOString())}`, 40, 9, font, muted); y -= 24;
  header();
  for (const r of data.rows) {
    if (y < 50) { page = doc.addPage([595.28, 841.89]); y = 800; header(); }
    text(fit(r.employee_name, 155, 9), 40, 9); text(fit(r.company_name, 145, 9), 200, 9);
    text(r.document_version === data.version ? "Gällande" : fit(`Tidigare (${r.document_filename})`, 100, 9), 350, 9, font, r.document_version === data.version ? ink : muted);
    text(stamp(r.accepted_at), 455, 9); y -= 15;
  }
  if (!data.rows.length) text("Ingen har godkänt planen ännu.", 40, 10, font, muted);
  doc.getPages().forEach((p, i, all) => p.drawText(`Byggliggaren · sida ${i + 1} av ${all.length}`, { x: 40, y: 24, size: 8, font, color: muted }));
  return new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" });
}
