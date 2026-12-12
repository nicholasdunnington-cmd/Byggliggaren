import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fetchAnalyticsRows } from "@/lib/analytics-pagination";
import { analyzeAttendance, validatedAttendancePairs, type AttendanceEvent } from "@/lib/attendance-analysis";
import { computeHours, type DayHours } from "@/lib/hours";
import { projectCheckinMethod, type CheckinMethod } from "@/lib/checkin-method";

export type MyStampSite = {
  employeeId: string;
  projectId: string;
  projectName: string;
  /** QR-skyltens kod: stämplingen sparas genom samma väg som QR-incheckningen. */
  token: string;
  method: CheckinMethod;
  scheduling: boolean;
  days: DayHours[];
  pendingReview: boolean;
  captureLocation: boolean;
  enforceLocation: boolean;
  last: { type: "in" | "out"; ts: string } | null;
};

/** Mina pass: de verksamhetsställen där den inloggade är upplagd som personal, med senaste stämpling. */
export const getMyStampSites = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MyStampSite[]> => {
    // Kopplingen mellan konto och personalrad avgörs av samma regel som Mina pass (inloggningens e-post).
    const { data: ids, error } = await context.supabase.rpc("my_employee_ids");
    if (error) throw new Error(error.message);
    const employeeIds = ((ids ?? []) as unknown as string[]).filter(Boolean);
    if (!employeeIds.length) return [];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error: rowsError } = await supabaseAdmin
      .from("employees")
      .select("id, companies!inner(project_id)")
      .in("id", employeeIds);
    if (rowsError) throw new Error(rowsError.message);
    const pairs = (rows ?? []).map((r) => ({ employeeId: r.id as string, projectId: (r.companies as unknown as { project_id: string }).project_id }));
    if (!pairs.length) return [];
    const { data: projects, error: projectsError } = await supabaseAdmin
      .from("projects")
      .select("id, name, active, qr_token, site_brand, checkin_method, capture_location, enforce_location, scheduling_enabled")
      .in("id", pairs.map((p) => p.projectId))
      .eq("site_brand", "personalloggen")
      .eq("active", true);
    if (projectsError) throw new Error(projectsError.message);
    const byId = new Map((projects ?? []).map((p) => [p.id as string, p]));
    const sites = await Promise.all(pairs.map(async (pair): Promise<MyStampSite | null> => {
      const project = byId.get(pair.projectId);
      if (!project) return null;
      const { data: last } = await supabaseAdmin
        .from("check_ins")
        .select("type, ts")
        .eq("employee_id", pair.employeeId)
        .eq("project_id", pair.projectId)
        .order("ts", { ascending: false })
        .limit(1)
        .maybeSingle();
      // Personal read only: same verified employee ID and restaurant as the stamp card.
      const since = new Date(); since.setDate(since.getDate() - 94);
      const [events, reviews] = await Promise.all([
        fetchAnalyticsRows<AttendanceEvent>((from, to) => supabaseAdmin.from("check_ins")
          .select("id, employee_id, type, ts").eq("employee_id", pair.employeeId).eq("project_id", pair.projectId)
          .gte("ts", since.toISOString()).order("ts").order("id").range(from, to)),
        fetchAnalyticsRows<{ fingerprint: string }>((from, to) => supabaseAdmin.from("attendance_reviews")
          .select("fingerprint").eq("project_id", pair.projectId).order("id").range(from, to)),
      ]);
      const issues = analyzeAttendance(events.data, new Set(reviews.data.map(r => r.fingerprint)));
      const safe = validatedAttendancePairs(events.data, issues).filter((e): e is AttendanceEvent & { type: "in" | "out" } => e.type === "in" || e.type === "out");
      const hours = computeHours(safe, [{ id: pair.employeeId, name: "", personal_number: null, company_name: "", company_org_nr: null }]);
      return {
        scheduling: project.scheduling_enabled !== false,
        days: hours[0]?.days ?? [],
        pendingReview: issues.some(i => i.blocking && !i.reviewed),
        employeeId: pair.employeeId,
        projectId: pair.projectId,
        projectName: project.name as string,
        token: project.qr_token as string,
        method: projectCheckinMethod(project),
        captureLocation: project.capture_location === true,
        enforceLocation: (project as { enforce_location?: boolean | null }).enforce_location === true,
        last: last ? { type: last.type === "in" ? "in" : "out", ts: last.ts as string } : null,
      };
    }));
    return sites.filter((s): s is MyStampSite => s !== null).sort((a, b) => a.projectName.localeCompare(b.projectName, "sv"));
  });
