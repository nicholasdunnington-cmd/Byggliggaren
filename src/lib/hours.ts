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

/** Längsta rimliga arbetspass i timmar – längre pass tolkas som glömd utcheckning. */
export const MAX_SHIFT_HOURS = 16;

/** Stockholm-offset (ms) vid en given UTC-tidpunkt. */
function stockholmOffsetMs(at: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: STOCKHOLM,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(new Date(at));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
  return asUtc - at;
}

/** UTC-tidpunkt (ms) för midnatt efter ett svenskt datum yyyy-mm-dd. */
function stockholmMidnightAfter(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const target = Date.UTC(y, m - 1, d + 1);
  // Förfinad två gånger för att klara DST-övergångar.
  const g1 = target - stockholmOffsetMs(target);
  return target - stockholmOffsetMs(g1);
}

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
        // Already checked in: the extra "in" is effectless, keep the first.
        if (openIn) continue;
        openIn = ev.ts;
      } else if (openIn) {
        const start = new Date(openIn).getTime();
        let end = new Date(ev.ts).getTime();
        let hours = (end - start) / 3_600_000;
        // Glömd utcheckning: passet pågick orimligt länge (t.ex. utcheckning
        // nästa morgon). Avsluta vid midnatt på incheckningsdagen i stället
        // för att räkna hela natten – eller slänga hela passet.
        if (hours > MAX_SHIFT_HOURS) {
          end = stockholmMidnightAfter(localDate(openIn));
          hours = (end - start) / 3_600_000;
        }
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
