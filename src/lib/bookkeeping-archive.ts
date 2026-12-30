import { supabase } from "@/integrations/supabase/client";
import { annualReportMissing, ledgerYear, manualPrevLeaves, minutesMissing, type AnnualForm, type AnnualFigures } from "./k2-report";

export const ARCHIVE_BUCKET = "bookkeeping-archives";
export type ArchiveVoucher = { id: string; voucher_number: number; fiscal_year: number; voucher_date: string; description: string; voucher_type: string; attachment_path: string | null };
export type ArchiveLine = { id: string; voucher_id: string; account_number: string; debit: number; credit: number };
export type ArchiveReceipt = { id: string; fiscal_year: number; receipt_number: string | null; project_name: string; amount: number; currency: string; created_at: string; stripe_invoice_id: string | null; stripe_pdf_url: string | null; stripe_hosted_invoice_url: string | null };

/** Advances by actual row count; a lower Cloud response cap never truncates an export. */
export async function archivePages<T>(read: (offset: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const { data, error } = await read(out.length);
    if (error) throw error;
    if (!data?.length) return out;
    out.push(...data);
  }
}

export const archiveCsv = (rows: unknown[][]) => "\ufeff" + rows.map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");

export async function loadArchiveSource(year: string, form: AnnualForm) {
  const [vouchers, lines, receipts] = await Promise.all([
    archivePages<ArchiveVoucher>((offset) => supabase.from("bookkeeping_vouchers").select("id,voucher_number,fiscal_year,voucher_date,description,voucher_type,attachment_path").lte("fiscal_year", Number(year)).order("fiscal_year").order("voucher_number").range(offset, offset + 199)),
    archivePages<ArchiveLine>((offset) => supabase.from("bookkeeping_voucher_lines").select("id,voucher_id,account_number,debit,credit").order("id").range(offset, offset + 199)),
    archivePages<ArchiveReceipt>((offset) => supabase.from("bookkeeping_archive_receipts").select("id,fiscal_year,receipt_number,project_name,amount,currency,created_at,stripe_invoice_id,stripe_pdf_url,stripe_hosted_invoice_url").eq("archive_year", Number(year)).order("id").range(offset, offset + 199).returns<ArchiveReceipt[]>()),
  ]);
  const ledger = ledgerYear(vouchers, lines, year);
  const prev = ledgerYear(vouchers, lines, String(Number(year) - 1));
  const figures: AnnualFigures = { year, current: ledger.leaves, previous: prev.hasData ? prev.leaves : form.manualPrev ? manualPrevLeaves(form.prev) : null, diff: ledger.diff };
  const selected = vouchers.filter((v) => v.fiscal_year === Number(year));
  const ids = new Set(selected.map((v) => v.id));
  return { vouchers: selected, lines: lines.filter((l) => ids.has(l.voucher_id)), receipts, figures };
}

export function archiveMissing(form: AnnualForm, figures: AnnualFigures, count: number, currentYear: number) {
  return [...(Number(figures.year) >= currentYear ? ["Räkenskapsåret är inte avslutat"] : []), ...(count ? [] : ["Året saknar verifikat"]), ...annualReportMissing(form, figures), ...minutesMissing(form)];
}

export async function buildYearArchive(
  year: string, form: AnnualForm, source: Awaited<ReturnType<typeof loadArchiveSource>>,
  receiptPdf: (id: string) => Promise<{ base64: string }>, progress: (text: string) => void,
) {
  const [{ strToU8, zipSync }, { createAnnualReportPdf }, { createAgmMinutesPdf }, { createFormalPdf }] = await Promise.all([
    import("fflate"), import("./k2-annual-report-pdf"), import("./agm-minutes-pdf"), import("./formal-pdf"),
  ]);
  const files: Record<string, Uint8Array> = {};
  const addText = (name: string, text: string) => { files[name] = strToU8(text); };
  files["Arsredovisning.pdf"] = await createAnnualReportPdf(form, source.figures);
  files["Arsstammoprotokoll.pdf"] = await createAgmMinutesPdf(form, source.figures);
  addText("Arsredovisningsuppgifter.json", JSON.stringify({ form, figures: source.figures }, null, 2));
  const byId = new Map(source.vouchers.map((v) => [v.id, v]));
  addText("Verifikat.csv", archiveCsv([
    ["År", "Verifikat", "Datum", "Beskrivning", "Typ", "Konto", "Debet", "Kredit"],
    ...source.lines.map((l) => { const v = byId.get(l.voucher_id)!; return [year, `V${v.voucher_number}`, v.voucher_date, v.description, v.voucher_type, l.account_number, l.debit, l.credit]; }),
  ]));
  addText("Kundfakturor.csv", archiveCsv([
    ["Årsserie", "Fakturanummer", "Utfärdad", "Projekt", "Belopp (öre)", "Valuta", "Stripe-faktura", "Original-PDF", "Original-faktura"],
    ...source.receipts.map((r) => [r.fiscal_year, r.receipt_number, r.created_at, r.project_name, r.amount, r.currency, r.stripe_invoice_id, r.stripe_pdf_url, r.stripe_hosted_invoice_url]),
  ]));
  for (const [index, v] of source.vouchers.entries()) {
    progress(`Verifikat ${index + 1} av ${source.vouchers.length}`);
    const pdf = await createFormalPdf(`Valverick AB · Verifikat V${v.voucher_number} · ${year}`);
    pdf.h1(`Verifikat V${v.voucher_number} · ${year}`);
    pdf.p(`${v.voucher_date} · ${v.description}`);
    pdf.table([{ width: 243 }, { width: 120, align: "right" }, { width: 120, align: "right" }], source.lines.filter((l) => l.voucher_id === v.id).map((l) => ({ cells: [l.account_number, Number(l.debit).toFixed(2), Number(l.credit).toFixed(2)] })), ["Konto", "Debet", "Kredit"]);
    files[`Verifikat/V${v.voucher_number}.pdf`] = await pdf.save();
    if (v.attachment_path) {
      const { data, error } = await supabase.storage.from("bookkeeping-attachments").download(v.attachment_path);
      if (error || !data) throw new Error(`Bilagan till V${v.voucher_number} kunde inte hämtas. Arkiveringen avbryts.`);
      const ext = v.attachment_path.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "bin";
      files[`Bilagor/V${v.voucher_number}-${v.id}.${ext}`] = new Uint8Array(await data.arrayBuffer());
    }
  }
  for (const [index, r] of source.receipts.entries()) {
    progress(`Kundfaktura/kvitto ${index + 1} av ${source.receipts.length}`);
    const pdf = await receiptPdf(r.id);
    files[`Kundfakturor/${r.fiscal_year}-${r.receipt_number ?? "utan-nummer"}-${r.id}.pdf`] = Uint8Array.from(atob(pdf.base64), (c) => c.charCodeAt(0));
  }
  const manifest = { year, createdAt: new Date().toISOString(), vouchers: source.vouchers.length, receipts: source.receipts.length, attachments: source.vouchers.filter((v) => v.attachment_path).length, files: Object.keys(files) };
  addText("Manifest.json", JSON.stringify(manifest, null, 2));
  addText("LAS-MIG.txt", `Valverick AB – årsarkiv ${year}\nInnehåller samtliga verifikat, tillgängliga uppladdade bilagor, egna kundfakturor/kvitton, årsredovisning och årsstämmoprotokoll.\nKundfakturornas PDF:er återskapas med den befintliga kvittofunktionen; länkar till Stripe-original finns i Kundfakturor.csv. Entreprenadkolls kunders egna fakturor ingår inte.\nHandlingarna ersätter inte undertecknade original. Spara även dessa separat.\n`);
  progress("Packar och sparar årsarkivet …");
  const bytes = zipSync(files, { level: 0 });
  if (bytes.byteLength > 50 * 1024 * 1024) throw new Error("Arkivet överstiger 50 MB. Året har inte arkiverats.");
  return { blob: new Blob([bytes as BlobPart], { type: "application/zip" }), manifest };
}