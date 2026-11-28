import { localDate } from "@/lib/hours";
import { periodRange, selfcheckEnabled, type SelfcheckEntry, type SelfcheckLog, type SelfcheckPoint } from "@/lib/selfcheck";

const POINT_COLS = "id, name, kind, frequency, min_temp, max_temp, help_key, sort, archived_at, created_at";
const LOG_COLS = "id, point_id, log_date, value, ok, limit_min, limit_max, action, note, signed_by_name, signed_at";

type Denied = { enabled: false; reason: "disabled" | "not_checked_in"; projectName: string };

async function workerContext(token: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: project, error } = await supabaseAdmin.from("projects")
    .select("id, name, active, site_brand, selfcheck_enabled").eq("qr_token", token).maybeSingle();
  if (error) throw new Error("Egenkontrollen kunde inte öppnas");
  if (!project) throw new Error("Verksamheten hittades inte");
  if (!project.active || !selfcheckEnabled(project)) {
    return { ok: false as const, denied: { enabled: false, reason: "disabled", projectName: project.name } satisfies Denied };
  }
  const { checkedInWorkerId } = await import("@/lib/worker-access.server");
  const employeeId = await checkedInWorkerId(project.id);
  if (!employeeId) return { ok: false as const, denied: { enabled: false, reason: "not_checked_in", projectName: project.name } satisfies Denied };
  const { data: employee } = await supabaseAdmin.from("employees").select("name").eq("id", employeeId).maybeSingle();
  return { ok: true as const, supabaseAdmin, project, employeeId, employeeName: employee?.name?.trim() || "Personal" };
}

/** Dagens egenkontroll för den som är incheckad på enheten. Datumet sätts alltid av servern. */
export async function loadWorkerSelfcheck(token: string) {
  const ctx = await workerContext(token);
  if (!ctx.ok) return ctx.denied;
  const { supabaseAdmin, project, employeeId, employeeName } = ctx;
  const date = localDate(new Date().toISOString());
  const week = periodRange("weekly", date);
  const month = periodRange("monthly", date);
  const from = week.from < month.from ? week.from : month.from;
  const [points, logs, shift] = await Promise.all([
    supabaseAdmin.from("selfcheck_points").select(POINT_COLS).eq("project_id", project.id).is("archived_at", null).order("sort").order("created_at"),
    supabaseAdmin.from("selfcheck_logs").select(LOG_COLS).eq("project_id", project.id).gte("log_date", from).lte("log_date", date).order("signed_at").limit(1000),
    supabaseAdmin.from("shifts").select("id").eq("project_id", project.id).eq("employee_id", employeeId).eq("shift_date", date).eq("selfcheck", true).eq("published", true).limit(1),
  ]);
  if (points.error || logs.error) throw new Error("Egenkontrollen kunde inte läsas");
  return {
    enabled: true as const,
    projectName: project.name,
    date,
    signerName: employeeName,
    responsible: (shift.data?.length ?? 0) > 0,
    points: (points.data ?? []) as SelfcheckPoint[],
    logs: (logs.data ?? []) as SelfcheckLog[],
  };
}

export async function signWorkerSelfcheck(token: string, entries: SelfcheckEntry[]) {
  const ctx = await workerContext(token);
  if (!ctx.ok) return { ok: false as const, error: ctx.denied.reason === "not_checked_in" ? "Checka in för att signera egenkontrollen" : "Egenkontrollen är inte påslagen" };
  const { supabaseAdmin, project, employeeId, employeeName } = ctx;
  const date = localDate(new Date().toISOString());
  const { data: points, error: pointError } = await supabaseAdmin.from("selfcheck_points")
    .select("id").eq("project_id", project.id).is("archived_at", null).in("id", entries.map((e) => e.pointId));
  if (pointError || (points?.length ?? 0) !== new Set(entries.map((e) => e.pointId)).size) {
    return { ok: false as const, error: "En kontrollpunkt finns inte längre. Ladda om sidan." };
  }
  const { error } = await supabaseAdmin.from("selfcheck_logs").insert(entries.map((e) => ({
    project_id: project.id, point_id: e.pointId, log_date: date, value: e.value, ok: e.ok,
    action: e.action, note: e.note, signed_by_name: employeeName, signed_by_employee: employeeId,
  })));
  if (error) {
    console.error("selfcheck sign failed", error.message);
    return { ok: false as const, error: /avvikelsen/i.test(error.message) ? "Ange vad ni gjorde åt avvikelsen" : "Kunde inte spara. Försök igen." };
  }
  return { ok: true as const, error: null };
}
