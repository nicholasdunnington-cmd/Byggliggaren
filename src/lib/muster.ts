// Who is on site right now, for the emergency roll call. Rows are ordered newest first.
export type MusterRow = { employee_id: string; type: string; ts: string; employees?: { name: string; phone?: string | null; role?: string | null; companies?: { name: string } | null } | null };
export type MusterPerson = { id: string; name: string; phone: string; company: string; role: string; since: string; earlierDay: boolean };

const day = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });

export function peopleOnSite(rows: MusterRow[], now = new Date()): MusterPerson[] {
  const seen = new Set<string>();
  const out: MusterPerson[] = [];
  for (const r of rows) {
    if (seen.has(r.employee_id)) continue;
    seen.add(r.employee_id);
    if (r.type !== "in" || !r.employees) continue;
    out.push({
      id: r.employee_id,
      name: r.employees.name,
      phone: r.employees.phone ?? "",
      company: r.employees.companies?.name ?? "",
      role: r.employees.role ?? "",
      since: r.ts,
      earlierDay: day(new Date(r.ts)) !== day(now),
    });
  }
  return out.sort((a, b) => a.company.localeCompare(b.company, "sv") || a.name.localeCompare(b.name, "sv"));
}
