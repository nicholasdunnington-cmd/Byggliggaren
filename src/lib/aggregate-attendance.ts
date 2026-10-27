import { localDate } from "./hours";

/** Validated in/out pairs (in followed by out) with company only — never names or personal numbers. */
export type AggregateEvent = { employee_id: string; type: string; ts: string; company: string };
export type AggregateShift = { employee_id: string; company: string; start: number; end: number };
export type DayAggregate = { date: string; persons: number; peak: number; hours: number; byCompany: Record<string, number> };
export type HourAggregate = { date: string; hour: number; present: number };

export function toShifts(events: AggregateEvent[]): AggregateShift[] {
  const out: AggregateShift[] = [];
  for (let i = 0; i + 1 < events.length; i += 2) {
    const a = events[i], b = events[i + 1];
    if (a.type !== "in" || b.type !== "out" || a.employee_id !== b.employee_id) continue;
    out.push({ employee_id: a.employee_id, company: a.company, start: Date.parse(a.ts), end: Date.parse(b.ts) });
  }
  return out;
}

const hourOf = (ms: number) => Number(new Date(ms).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", hour: "2-digit", hourCycle: "h23" }));

/** Shifts are attributed to the day they started (Stockholm time). */
export function aggregateByDay(shifts: AggregateShift[], from: string, to: string): DayAggregate[] {
  const days = new Map<string, AggregateShift[]>();
  for (const s of shifts) {
    const d = localDate(new Date(s.start).toISOString());
    if (d < from || d > to) continue;
    days.set(d, [...(days.get(d) ?? []), s]);
  }
  return [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, list]) => {
    const byCompany: Record<string, number> = {};
    const seen = new Map<string, Set<string>>();
    for (const s of list) { const set = seen.get(s.company) ?? new Set(); set.add(s.employee_id); seen.set(s.company, set); }
    for (const [c, set] of seen) byCompany[c] = set.size;
    const points = list.flatMap(s => [[s.start, 1], [s.end, -1]] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let cur = 0, peak = 0;
    for (const [, d] of points) { cur += d; peak = Math.max(peak, cur); }
    return {
      date,
      persons: new Set(list.map(s => s.employee_id)).size,
      peak,
      hours: Math.round(list.reduce((t, s) => t + (s.end - s.start) / 3600000, 0) * 100) / 100,
      byCompany,
    };
  });
}

/** Number of distinct persons present at any time during each clock hour of a day. */
export function aggregateByHour(shifts: AggregateShift[], date: string): HourAggregate[] {
  const ids = new Map<number, Set<string>>();
  for (const s of shifts) {
    // Stockholm offsets are whole hours, so UTC hour boundaries equal local ones.
    for (let t = s.start - (s.start % 3600000); t < s.end; t += 3600000) {
      if (localDate(new Date(t).toISOString()) !== date) continue;
      const h = hourOf(t);
      const set = ids.get(h) ?? new Set<string>();
      set.add(s.employee_id);
      ids.set(h, set);
    }
  }
  return [...ids.entries()].sort(([a], [b]) => a - b).map(([hour, set]) => ({ date, hour, present: set.size }));
}
