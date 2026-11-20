import type { CompanyHours } from "./hours";

/** Company-level month summary for the client (byggherre); no personal identity numbers. */
export type ClientReportRow = { company: string; orgNr: string; people: number; days: number; hours: number };
export type ClientReport = { rows: ClientReportRow[]; people: number; companies: number; hours: number; personDays: number };

export function summarizeForClient(groups: CompanyHours[]): ClientReport {
  const rows = groups.map((g) => ({
    company: g.company_name,
    orgNr: g.company_org_nr ?? "",
    people: g.employees.length,
    days: new Set(g.employees.flatMap((e) => e.days.map((d) => d.date))).size,
    hours: Math.round(g.total * 100) / 100,
  })).sort((a, b) => b.hours - a.hours || a.company.localeCompare(b.company, "sv"));
  return {
    rows,
    companies: rows.length,
    people: rows.reduce((s, r) => s + r.people, 0),
    personDays: groups.reduce((s, g) => s + g.employees.reduce((t, e) => t + e.days.length, 0), 0),
    hours: Math.round(rows.reduce((s, r) => s + r.hours, 0) * 100) / 100,
  };
}
