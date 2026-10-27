// Pure helpers: turn check-in/out events into worked hours per person, company and day.

export type CheckInEvent = {
  employee_id: string;
  type: "in" | "out";
  ts: string;
};

export type EmployeeInfo = {
  id: string;
  name: string;
  personal_number: string | null;
  company_name: string;
  company_org_nr: string | null;
};

export type DayHours = { date: string; hours: number };

export type EmployeeHours = {
  employee_id: string;
  name: string;
  personal_number: string | null;
  company_name: string;
  company_org_nr: string | null;
  days: DayHours[];
  total: number;
};

const STOCKHOLM = "Europe/Stockholm";

/** yyyy-mm-dd in Swedish local time. */
export function localDate(iso: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: STOCKHOLM,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** Granskningsgräns – aldrig en automatisk sluttid eller ett lagkrav. */
export const MAX_SHIFT_HOURS = 16;

/**
 * Pairs each "in" with the next "out" for the same employee.
 * Unclosed sessions are ignored (they are still ongoing / missing a checkout).
 * A repeated "in" while already checked in is effectless: the first
 * check-in of the session is kept, so an accidental second tap never
 * shortens or zeroes the day. A repeated "out" with no open session
 * is likewise ignored.
 */
export function computeHours(events: CheckInEvent[], employees: EmployeeInfo[]): EmployeeHours[] {
  const byEmployee = new Map<string, CheckInEvent[]>();
  for (const e of events) {
    const list = byEmployee.get(e.employee_id) ?? [];
    list.push(e);
    byEmployee.set(e.employee_id, list);
  }

  const out: EmployeeHours[] = [];
  for (const emp of employees) {
    const list = (byEmployee.get(emp.id) ?? []).slice().sort((a, b) => a.ts.localeCompare(b.ts));
    const dayMap = new Map<string, number>();
    let openIn: string | null = null;
    for (const ev of list) {
      if (ev.type === "in") {
        // Already checked in within the same shift: the extra "in" is effectless.
        // An open session older than MAX_SHIFT_HOURS is a forgotten checkout:
        // it stays unpaired (for review) and this "in" starts a new shift.
        if (openIn && (Date.parse(ev.ts) - Date.parse(openIn)) / 3_600_000 <= MAX_SHIFT_HOURS) continue;
        openIn = ev.ts;
      } else if (openIn) {
        const start = new Date(openIn).getTime();
        const end = new Date(ev.ts).getTime();
        const hours = (end - start) / 3_600_000;
        if (hours > 0) {
          const key = localDate(openIn);
          dayMap.set(key, (dayMap.get(key) ?? 0) + hours);
        }
        openIn = null;
      }
    }
    const days = [...dayMap.entries()]
      .map(([date, hours]) => ({ date, hours: round2(hours) }))
      .sort((a, b) => a.date.localeCompare(b.date));
    if (days.length === 0) continue;
    out.push({
      employee_id: emp.id,
      name: emp.name,
      personal_number: emp.personal_number,
      company_name: emp.company_name,
      company_org_nr: emp.company_org_nr,
      days,
      total: round2(days.reduce((s, d) => s + d.hours, 0)),
    });
  }
  return out.sort((a, b) => a.company_name.localeCompare(b.company_name, "sv") || a.name.localeCompare(b.name, "sv"));
}

export type CompanyHours = {
  company_name: string;
  company_org_nr: string | null;
  total: number;
  employees: EmployeeHours[];
};

export function groupByCompany(rows: EmployeeHours[]): CompanyHours[] {
  const map = new Map<string, CompanyHours>();
  for (const r of rows) {
    const key = r.company_org_nr?.trim() || r.company_name.trim().toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.employees.push(r);
      existing.total = round2(existing.total + r.total);
    } else {
      map.set(key, {
        company_name: r.company_name,
        company_org_nr: r.company_org_nr,
        total: r.total,
        employees: [r],
      });
    }
  }
  return [...map.values()].sort((a, b) => a.company_name.localeCompare(b.company_name, "sv"));
}
