export type CheckInRow = {
  id: string;
  employee_id: string;
  type: string;
  ts: string;
  employees?: { name: string; role: string | null; companies?: { name: string } | null } | null;
};

export type LiveEntry = {
  id: string;
  name: string;
  company: string;
  role: string;
  inTime: string;
};

export function computeLivePresence(rows: CheckInRow[]): LiveEntry[] {
  // rows sorted desc by ts
  const seen = new Map<string, CheckInRow>();
  for (const r of rows) {
    if (!seen.has(r.employee_id)) seen.set(r.employee_id, r);
  }
  const out: LiveEntry[] = [];
  for (const [eid, r] of seen) {
    if (r.type === "in" && r.employees) {
      out.push({
        id: eid,
        name: r.employees.name,
        company: r.employees.companies?.name ?? "",
        role: r.employees.role ?? "",
        inTime: r.ts,
      });
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

const SE_TZ = "Europe/Stockholm";

/** Alla tider visas i svensk tid (Europe/Stockholm), oavsett enhetens tidszon. */
export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: SE_TZ });
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: SE_TZ });
}

export const SWEDISH_TIME_NOTE = "Alla tider visas i svensk tid (CET/CEST).";

