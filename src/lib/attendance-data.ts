import { fetchAnalyticsRows } from "./analytics-pagination";
import { analyzeAttendance } from "./attendance-analysis";

export type AttendanceRow = { id: string; employee_id: string; ts: string; type: string; employees: { name: string; personal_number: string | null; companies: { name: string; org_nr: string | null } | null } | null };
export type AttendanceAudit = { id: string; check_in_id: string; edited_by: string; created_at: string; old_ts: string | null; old_type: string | null; new_ts: string; new_type: string; reason: string; action: string; editor_name?: string | null; editor_identity?: string | null };
export type AttendanceReview = { id: string; fingerprint: string; reason: string; reviewed_by: string; created_at: string };
type Db = { from: (table: string) => any };
export async function loadAttendance(db: Db, projectId: string) {
  const [events, audits, reviews] = await Promise.all([
    fetchAnalyticsRows<AttendanceRow>((from,to) => db.from("check_ins").select("id,employee_id,type,ts,employees(name,personal_number,companies(name,org_nr))").eq("project_id", projectId).order("ts").order("id").range(from,to)),
    fetchAnalyticsRows<AttendanceAudit>((from,to) => db.from("check_in_audits").select("*").eq("project_id", projectId).order("created_at").order("id").range(from,to)),
    fetchAnalyticsRows<AttendanceReview>((from,to) => db.from("attendance_reviews").select("*").eq("project_id", projectId).order("created_at").order("id").range(from,to)),
  ]);
  const keys = new Set(reviews.data.map(r => r.fingerprint));
  const issues = analyzeAttendance(events.data, keys);
  const unresolved = issues.filter(i => i.blocking && !i.reviewed);
  const safeEvents = events.data.filter(e => !unresolved.some(i => {
    if (i.employee_id !== e.employee_id) return false;
    const start = i.events[0].ts;
    const end = i.events[i.events.length - 1].ts;
    return i.kind === "missing_out" ? e.ts >= start : e.ts >= start && e.ts <= end;
  }));
  return { rows: events.data, audits: audits.data, reviews: reviews.data, issues, safeEvents };
}