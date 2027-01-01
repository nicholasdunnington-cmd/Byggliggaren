import type { PDFFont, PDFPage } from "pdf-lib";

export type PdfColumn = { width: number; align?: "left" | "right" };
export type PdfRow = { cells: string[]; bold?: boolean; ruleAbove?: boolean; indent?: number; gapAbove?: number };

const A4: [number, number] = [595.28, 841.89];
const M = 56;

/** Enkel sidskrivare för formella svartvita handlingar (årsredovisning, protokoll). */
export async function createFormalPdf(footer: string) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.08, 0.08), muted = rgb(0.4, 0.4, 0.4), rule = rgb(0.55, 0.55, 0.55);
  const width = A4[0] - 2 * M;
  let page: PDFPage = doc.addPage(A4);
  let y = A4[1] - M;
  const numberedPages = new Set<PDFPage>([page]);
  let numberedSection = true;

  const safe = (s: string) => [...(s ?? "")].map((c) => {
    if (c === "\n") return c;
    try { font.encodeText(c); return c; } catch { return c === "\u00a0" || c === "\u202f" ? " " : "?"; }
  }).join("");
  const newPage = (options: { numbered?: boolean } = {}) => {
    if (options.numbered !== undefined) numberedSection = options.numbered;
    page = doc.addPage(A4);
    if (numberedSection) numberedPages.add(page);
    y = A4[1] - M;
  };
  const need = (h: number) => { if (y - h < M + 24) newPage(); };
  const wrap = (s: string, size: number, w: number, f: PDFFont) => {
    const out: string[] = [];
    for (const block of safe(s).split("\n")) {
      let line = "";
      for (const word of block.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (line && f.widthOfTextAtSize(next, size) > w) { out.push(line); line = word; } else line = next;
      }
      out.push(line);
    }
    return out;
  };
  const draw = (s: string, x: number, size: number, f: PDFFont, color = ink) => page.drawText(s, { x, y, size, font: f, color });

  const api = {
    width,
    newPage,
    gap(h: number) { y -= h; },
    /** Ser till att ett stycke på `h` punkter inte delas över sidbrytningen. */
    keep(h: number) { need(h); },
    centered(s: string, size: number, isBold = false, color: "ink" | "muted" = "ink") {
      const f = isBold ? bold : font;
      for (const line of wrap(s, size, width, f)) {
        need(size + 6);
        draw(line, M + (width - f.widthOfTextAtSize(line, size)) / 2, size, f, color === "muted" ? muted : ink);
        y -= size + 6;
      }
    },
    h1(s: string) { need(60); y -= 6; draw(safe(s), M, 15, bold); y -= 24; },
    h2(s: string) { need(44); y -= 8; draw(safe(s), M, 11.5, bold); y -= 18; },
    p(s: string, opts: { bold?: boolean; muted?: boolean; size?: number; indent?: number } = {}) {
      const size = opts.size ?? 10, f = opts.bold ? bold : font, x = M + (opts.indent ?? 0);
      for (const line of wrap(s, size, width - (opts.indent ?? 0), f)) {
        need(size + 4.5);
        if (line) draw(line, x, size, f, opts.muted ? muted : ink);
        y -= size + 4.5;
      }
      y -= 4;
    },
    table(columns: PdfColumn[], rows: PdfRow[], header?: string[]) {
      if (header?.[1] === "Not" && rows.every((row) => !(row.cells[1] ?? "").trim())) {
        const noteWidth = columns[1]?.width ?? 0;
        columns = columns.filter((_, i) => i !== 1).map((col, i) => i === 0 ? { ...col, width: col.width + noteWidth } : col);
        header = header.filter((_, i) => i !== 1);
        rows = rows.map((row) => ({ ...row, cells: row.cells.filter((_, i) => i !== 1) }));
      }
      const size = 9.5;
      const xs: number[] = [];
      let x = M;
      for (const c of columns) { xs.push(x); x += c.width; }
      const cell = (text: string, i: number, f: PDFFont, indent = 0, color = ink) => {
        const col = columns[i];
        if (!col || !text) return 0;
        const left = xs[i] ?? M;
        if (col.align === "right") {
          const lines = safe(text).split("\n");
          lines.forEach((t, n) => page.drawText(t, { x: left + col.width - f.widthOfTextAtSize(t, size), y: y - n * (size + 3), size, font: f, color }));
          return lines.length;
        }
        const lines = wrap(text, size, col.width - indent - 6, f);
        lines.forEach((line, n) => page.drawText(line, { x: left + indent, y: y - n * (size + 3), size, font: f, color }));
        return lines.length;
      };
      const rowHeight = (r: string[], f: PDFFont, indent = 0) => {
        const n = Math.max(1, ...columns.map((col, i) => col.align === "right"
          ? safe(r[i] ?? "").split("\n").length
          : wrap(r[i] ?? "", size, col.width - (i === 0 ? indent : 0) - 6, f).length));
        return n * (size + 3) + 3;
      };
      if (header) {
        need(40);
        header.forEach((h, i) => cell(h, i, bold, 0, muted));
        y -= rowHeight(header, bold);
        page.drawLine({ start: { x: M, y: y + size + 1 }, end: { x: M + width, y: y + size + 1 }, thickness: 0.6, color: rule });
        y -= 2;
      }
      for (const row of rows) {
        const f = row.bold ? bold : font;
        const h = rowHeight(row.cells, f, row.indent ?? 0);
        if (row.gapAbove) y -= row.gapAbove;
        need(h + 4);
        if (row.ruleAbove) page.drawLine({ start: { x: M, y: y + size + 2 }, end: { x: M + width, y: y + size + 2 }, thickness: 0.5, color: rule });
        row.cells.forEach((text, i) => cell(text, i, f, i === 0 ? row.indent ?? 0 : 0));
        y -= h;
      }
      y -= 8;
    },
    /** Underskriftsrad med namnförtydligande under linjen. */
    signature(name: string, role: string) {
      need(64);
      y -= 34;
      page.drawLine({ start: { x: M, y }, end: { x: M + 250, y }, thickness: 0.6, color: ink });
      y -= 13;
      draw(safe(name || "Namnförtydligande"), M, 10, font, name ? ink : muted);
      if (role) { y -= 12; draw(safe(role), M, 9, font, muted); }
      y -= 10;
    },
    async save() {
      const pages = doc.getPages().filter((p) => numberedPages.has(p));
      pages.forEach((p, i) => {
        const label = safe(`${footer}  ·  Sida ${i + 1} (${pages.length})`);
        p.drawText(label, { x: M, y: 30, size: 8, font, color: muted });
      });
      return doc.save();
    },
  };
  return api;
}
