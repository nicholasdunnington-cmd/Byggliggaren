/** Browser-safe: the "Att fakturera" list — the file for the bookkeeping program, overdue invoices and how old paid jobs are folded away. */
import { exVat, invoiceBasis, type EkItem } from "./ek-jobs";

export const EK_DEFAULT_PAYMENT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export type EkExportJob = EkItem & { id: string; customer_name: string; address: string; total_hours: number | null; material_total: number | null; rot_eligible?: boolean | null; payment_days?: number | null; approved_at?: string | null };
export type EkExportRow = { customer: string; address: string; description: string; labourExVat: number; otherExVat: number; materialExVat: number; totalExVat: number; vat: number; total: number; rot: string; paymentDays: number };

/**
 * One invoice row per job from what the customer approved. Null while the amount is unknown
 * (running account without hours), so a file never carries an invented sum.
 */
export function exportRow(job: EkExportJob, changes: EkItem[]): EkExportRow | null {
  const basis = invoiceBasis(job, changes, job.total_hours, job.material_total);
  if (basis.total == null || basis.approved.length === 0) return null;
  const material = basis.fixedMaterial + basis.material + (basis.materialMarkup ?? 0);
  const totalExVat = exVat(basis.total);
  const materialExVat = exVat(material);
  const otherExVat = exVat(basis.fixedOther);
  return {
    customer: job.customer_name, address: job.address, description: job.description,
    // Arbete är resten, så att delarna alltid summerar till totalen trots avrundning.
    labourExVat: totalExVat - materialExVat - otherExVat, otherExVat, materialExVat, totalExVat, vat: basis.total - totalExVat, total: basis.total,
    rot: job.rot_eligible === true ? "Ja" : job.rot_eligible === false ? "Nej" : "",
    paymentDays: job.payment_days ?? EK_DEFAULT_PAYMENT_DAYS,
  };
}

const HEADER = ["Kund", "Jobbadress", "Beskrivning", "Arbete exkl. moms", "Material exkl. moms", "Summa exkl. moms", "Moms", "Summa inkl. moms", "ROT-avdrag", "Betalningsvillkor (dagar)", "Övriga kostnader exkl. moms"];
/** Text that starts like a formula is neutralised, since the file is opened in spreadsheet programs. */
const cell = (value: string | number) => {
  const text = typeof value === "number" ? String(value) : value.replace(/\r?\n/g, " ").trim().replace(/^([=+\-@])/, "'$1");
  return /[";]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Semicolon-separated with a byte order mark: opens with å, ä and ö intact in Excel and reads into bookkeeping programs. */
export function exportCsv(rows: EkExportRow[]): string {
  const lines = rows.map(r => [r.customer, r.address, r.description, r.labourExVat, r.materialExVat, r.totalExVat, r.vat, r.total, r.rot, r.paymentDays, r.otherExVat].map(cell).join(";"));
  return `\uFEFF${[HEADER.join(";"), ...lines].join("\r\n")}\r\n`;
}

export const exportFilename = (now: Date) => `fakturaunderlag-${new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(now)}.csv`;

/** When an invoiced job should have been paid; null when it is not invoiced or already paid. */
export function paymentDue(job: { invoiced_at?: string | null; paid_at?: string | null; payment_days?: number | null }): Date | null {
  if (!job.invoiced_at || job.paid_at) return null;
  const sent = new Date(job.invoiced_at).getTime();
  return Number.isNaN(sent) ? null : new Date(sent + (job.payment_days ?? EK_DEFAULT_PAYMENT_DAYS) * DAY_MS);
}
export function isOverdue(job: { invoiced_at?: string | null; paid_at?: string | null; payment_days?: number | null }, now: Date): boolean {
  const due = paymentDue(job);
  return due != null && due.getTime() < now.getTime();
}

/** Paid jobs by the month they were paid, newest first: "december 2026". */
export function paidByMonth<T extends { paid_at?: string | null }>(jobs: T[]): { month: string; rows: T[] }[] {
  const label = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", month: "long", year: "numeric" });
  const sorted = jobs.filter(job => job.paid_at).sort((a, b) => (b.paid_at ?? "").localeCompare(a.paid_at ?? ""));
  const groups: { month: string; rows: T[] }[] = [];
  for (const job of sorted) {
    const month = label.format(new Date(job.paid_at ?? ""));
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.rows.push(job); else groups.push({ month, rows: [job] });
  }
  return groups;
}
