/** OB, avvikelser och löneunderlag för Restaurangboken. Webbläsarsäkert. */
export type ObSettings = { weekdayStart: string; weekdayEnd: string; weekendStart: string; weekendEnd: string };
export const DEFAULT_OB: ObSettings = { weekdayStart: "20:00", weekdayEnd: "06:00", weekendStart: "20:00", weekendEnd: "06:00" };

export function parseObSettings(v: unknown): ObSettings {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const t = (x: unknown, d: string) => (typeof x === "string" && /^\d{2}:\d{2}$/.test(x) ? x : d);
  return { weekdayStart: t(o.weekdayStart, DEFAULT_OB.weekdayStart), weekdayEnd: t(o.weekdayEnd, DEFAULT_OB.weekdayEnd), weekendStart: t(o.weekendStart, DEFAULT_OB.weekendStart), weekendEnd: t(o.weekendEnd, DEFAULT_OB.weekendEnd) };
}

const mins = (hm: string) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };

/** Lokal (Europe/Stockholm) veckodag 0=mån..6=sön och minut på dygnet. */
function local(ms: number) {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms));
  const wd = parts.find((p) => p.type === "weekday")!.value.toLowerCase();
  const day = ["mån", "tis", "ons", "tors", "fre", "lör", "sön"].findIndex((d) => wd.startsWith(d.slice(0, 3)));
  return { day, minute: Number(parts.find((p) => p.type === "hour")!.value) * 60 + Number(parts.find((p) => p.type === "minute")!.value) };
}

/** Klassar en minut: helg = fre från weekendStart till mån weekendEnd; vardag = kvällar/nätter mån–tors (+ fre morgon). */
export function classifyMinute(day: number, minute: number, s: ObSettings): "ordinary" | "weekday" | "weekend" {
  const ws = mins(s.weekendStart), we = mins(s.weekendEnd), vs = mins(s.weekdayStart), ve = mins(s.weekdayEnd);
  if ((day === 4 && minute >= ws) || day === 5 || day === 6 || (day === 0 && minute < we)) return "weekend";
  if (minute >= vs || minute < ve) return "weekday";
  return "ordinary";
}

export type ObSplit = { ordinary: number; weekday: number; weekend: number; total: number };

export function splitInterval(startMs: number, endMs: number, s: ObSettings): ObSplit {
  const r = { ordinary: 0, weekday: 0, weekend: 0, total: 0 };
  for (let t = startMs; t < endMs; t += 60_000) {
    const { day, minute } = local(t);
    r[classifyMinute(day, minute, s)] += 1;
  }
  const h = (n: number) => Math.round((n / 60) * 100) / 100;
  return { ordinary: h(r.ordinary), weekday: h(r.weekday), weekend: h(r.weekend), total: h(r.ordinary + r.weekday + r.weekend) };
}

export type Interval = { employee_id: string; start: number; end: number };
/** Parar in/ut per person; ut mer än 16 h efter in räknas inte. */
export function pairCheckIns(events: { employee_id: string; type: "in" | "out"; ts: string }[]): Interval[] {
  const by = new Map<string, typeof events>();
  for (const e of events) by.set(e.employee_id, [...(by.get(e.employee_id) ?? []), e]);
  const out: Interval[] = [];
  for (const [emp, list] of by) {
    let open: number | null = null;
    for (const e of [...list].sort((a, b) => a.ts.localeCompare(b.ts))) {
      const t = Date.parse(e.ts);
      if (e.type === "in") open = t;
      else if (open !== null) { if (t - open <= 16 * 3600_000) out.push({ employee_id: emp, start: open, end: t }); open = null; }
    }
  }
  return out;
}

export type ShiftLike = { employee_id: string; shift_date: string; start_time: string; end_time: string };
export type Deviation = { employee_id: string; date: string; kind: "early" | "late" | "unplanned" | "missing" | "short"; minutes: number; text: string };

const stockholmMs = (date: string, hm: string) => {
  const guess = Date.parse(`${date}T${hm}:00Z`);
  const { minute } = local(guess);
  const off = ((minute - mins(hm)) + 1440) % 1440; // 60 eller 120
  return guess - (off > 720 ? off - 1440 : off) * 60_000;
};
const localDate = (ms: number) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });

/** Jämför schemalagda pass med stämplingar. Tolerans i minuter. */
export function findDeviations(shifts: ShiftLike[], intervals: Interval[], tolerance = 15): Deviation[] {
  const res: Deviation[] = [];
  const used = new Set<Interval>();
  for (const s of shifts) {
    const ps = stockholmMs(s.shift_date, s.start_time.slice(0, 5)), pe = stockholmMs(s.shift_date, s.end_time.slice(0, 5));
    const match = intervals.find((i) => !used.has(i) && i.employee_id === s.employee_id && i.start < pe + 3600_000 && i.end > ps - 3600_000);
    if (!match) { res.push({ employee_id: s.employee_id, date: s.shift_date, kind: "missing", minutes: Math.round((pe - ps) / 60000), text: "Schemalagd men ingen stämpling" }); continue; }
    used.add(match);
    const early = Math.round((ps - match.start) / 60000), late = Math.round((match.end - pe) / 60000);
    if (early > tolerance) res.push({ employee_id: s.employee_id, date: s.shift_date, kind: "early", minutes: early, text: `Började ${early} min före schemat` });
    if (late > tolerance) res.push({ employee_id: s.employee_id, date: s.shift_date, kind: "late", minutes: late, text: `Slutade ${late} min efter schemat` });
    if (-late > tolerance) res.push({ employee_id: s.employee_id, date: s.shift_date, kind: "short", minutes: -late, text: `Slutade ${-late} min före schemat` });
  }
  for (const i of intervals) if (!used.has(i)) res.push({ employee_id: i.employee_id, date: localDate(i.start), kind: "unplanned", minutes: Math.round((i.end - i.start) / 60000), text: "Stämplat pass utan schema" });
  return res.sort((a, b) => a.date.localeCompare(b.date));
}

export type PayrollRow = { name: string; personal_number: string } & ObSplit & { shifts: number; meals: number };
/** Personalmåltider: ett pass på minst 4 timmar räknas som en måltid (underlag, ingen skatteberäkning). */
export function buildPayroll(intervals: Interval[], people: Map<string, { name: string; personal_number: string }>, s: ObSettings): PayrollRow[] {
  const rows = new Map<string, PayrollRow>();
  for (const i of intervals) {
    const p = people.get(i.employee_id) ?? { name: "Okänd", personal_number: "" };
    const r = rows.get(i.employee_id) ?? { ...p, ordinary: 0, weekday: 0, weekend: 0, total: 0, shifts: 0, meals: 0 };
    const sp = splitInterval(i.start, i.end, s);
    r.ordinary += sp.ordinary; r.weekday += sp.weekday; r.weekend += sp.weekend; r.total += sp.total; r.shifts += 1;
    if (sp.total >= 4) r.meals += 1;
    rows.set(i.employee_id, r);
  }
  const f = (n: number) => Math.round(n * 100) / 100;
  return [...rows.values()].map((r) => ({ ...r, ordinary: f(r.ordinary), weekday: f(r.weekday), weekend: f(r.weekend), total: f(r.total) })).sort((a, b) => a.name.localeCompare(b.name, "sv"));
}

export function payrollCsv(rows: PayrollRow[]): string {
  const n = (x: number) => x.toFixed(2).replace(".", ",");
  const esc = (x: string) => `"${x.replace(/"/g, '""')}"`;
  return ["Namn;Personnummer;Ordinarie timmar;OB vardag;OB helg;Totalt;Antal pass;Personalmåltider", ...rows.map((r) => [esc(r.name), esc(r.personal_number), n(r.ordinary), n(r.weekday), n(r.weekend), n(r.total), r.shifts, r.meals].join(";"))].join("\r\n");
}

/** Importvänlig lönefil: en rad per person och löneart (timmar), utan belopp. */
export function payrollImportCsv(rows: PayrollRow[], period: string): string {
  const n = (x: number) => x.toFixed(2).replace(".", ",");
  const esc = (x: string) => `"${x.replace(/"/g, '""')}"`;
  const out = ["Period;Personnummer;Namn;Löneart;Antal;Enhet"];
  for (const r of rows) {
    const items: [string, number, string][] = [["Ordinarie tid", r.ordinary, "tim"], ["OB vardag", r.weekday, "tim"], ["OB helg", r.weekend, "tim"], ["Personalmåltider", r.meals, "st"]];
    for (const [art, v, unit] of items) if (v > 0) out.push([period, esc(r.personal_number), esc(r.name), art, unit === "st" ? String(v) : n(v), unit].join(";"));
  }
  return out.join("\r\n");
}
