import { localDate, MAX_SHIFT_HOURS } from "./hours";

export type AttendanceEvent = { id: string; employee_id: string; ts: string; type: string };
export type AttendanceIssue = { key: string; employee_id: string; date: string; kind: "duplicate_in" | "duplicate_out" | "missing_in" | "missing_out" | "long_shift"; events: AttendanceEvent[]; blocking: boolean; reviewed: boolean };
export const REVIEW_SHIFT_HOURS = MAX_SHIFT_HOURS;
/** A new "in" after an open session older than the review limit starts a new shift. */
const isStale = (start: AttendanceEvent, next: AttendanceEvent) => (Date.parse(next.ts) - Date.parse(start.ts)) / 3600000 > REVIEW_SHIFT_HOURS;
export function attendanceKey(kind: string, events: AttendanceEvent[]) {
  return JSON.stringify([kind, ...events.map(e => [e.id, e.employee_id, e.type, e.ts])]);
}
export function analyzeAttendance(events: AttendanceEvent[], reviews: Set<string> = new Set(), now = Date.now()) {
  const issues: AttendanceIssue[] = [];
  const open = new Map<string, AttendanceEvent>();
  const last = new Map<string, AttendanceEvent>();
  const context = new Map<string, AttendanceEvent[]>();
  const add = (kind: AttendanceIssue["kind"], rows: AttendanceEvent[], blocking: boolean) => {
    const key = attendanceKey(kind, rows);
    issues.push({ key, kind, events: rows, employee_id: rows[0].employee_id, date: localDate(rows[0].ts), blocking, reviewed: reviews.has(key) });
  };
  for (const e of [...events].sort((a,b) => a.ts.localeCompare(b.ts) || a.id.localeCompare(b.id))) {
    const start = open.get(e.employee_id);
    if (e.type === "in") {
      if (start && isStale(start, e)) { add("missing_out", [start], true); open.set(e.employee_id, e); context.set(e.employee_id,[e]); }
      else if (start) { add("duplicate_in", [start, e], false); context.set(e.employee_id,[...(context.get(e.employee_id) ?? [start]),e]); }
      else { open.set(e.employee_id, e); context.set(e.employee_id,[e]); }
    } else if (start) {
      if ((Date.parse(e.ts) - Date.parse(start.ts)) / 3600000 > REVIEW_SHIFT_HOURS) add("long_shift", [...(context.get(e.employee_id) ?? [start]), e], true);
      open.delete(e.employee_id);
    } else {
      const previous = last.get(e.employee_id);
      add(previous?.type === "out" ? "duplicate_out" : "missing_in", [e], previous?.type !== "out");
    }
    last.set(e.employee_id, e);
  }
  for (const e of open.values()) {
    if ((now - Date.parse(e.ts)) / 3600000 > REVIEW_SHIFT_HOURS) add("missing_out", [e], true);
  }
  return issues;
}

/** Emit only validated pairs, never re-pair a filtered stream of individual events. */
export function validatedAttendancePairs<T extends AttendanceEvent>(events: T[], issues: AttendanceIssue[]) {
  const unresolvedStarts = new Set(issues.filter(i => i.blocking && !i.reviewed).map(i => i.events[0].id));
  const pairs: T[] = [];
  const open = new Map<string,T>();
  for (const e of [...events].sort((a,b) => a.ts.localeCompare(b.ts) || a.id.localeCompare(b.id))) {
    if (e.type === "in") { const s = open.get(e.employee_id); if (!s || isStale(s, e)) open.set(e.employee_id,e); }
    else {
      const start = open.get(e.employee_id);
      if (start && !unresolvedStarts.has(start.id)) pairs.push(start,e);
      open.delete(e.employee_id);
    }
  }
  return pairs;
}