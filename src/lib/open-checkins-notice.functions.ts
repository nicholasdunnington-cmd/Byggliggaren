import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Gräns i timmar för hur länge någon får stå kvar incheckad innan vi varnar. */
const THRESHOLD_HOURS = 16;

type ProjectNotice = {
  projectId: string;
  projectName: string;
  people: number;
  maxHours: number;
};

/**
 * Hittar projekt där någon varit incheckad längre än 16 timmar och där
 * automatisk utcheckning inte är aktiverad. Endast projekt som användaren äger.
 */
export const getStaleCheckinNotice = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { loadNoticeSettings, resolveNoticeSite } = await import("@/lib/notice-settings.server");
    const { noticeForSite } = await import("@/lib/notice-settings");
    const cfg = noticeForSite(await loadNoticeSettings(), "stale_checkin", resolveNoticeSite(null));
    const threshold = cfg.threshold_hours || THRESHOLD_HOURS;
    if (!cfg.enabled) return { thresholdHours: threshold, projects: [] as ProjectNotice[] };

    const { data: projects } = await supabase
      .from("projects")
      .select("id, name, start_date, created_at")
      .eq("owner_id", userId)
      .eq("active", true);

    if (!projects || projects.length === 0) {
      return { thresholdHours: threshold, projects: [] as ProjectNotice[] };
    }

    // Visa inget förrän projektet kommit igång och det gått 2 veckor sedan betalning.
    const { filterNoticeEligibleProjects } = await import("@/lib/notice-eligibility.server");
    const eligibleProjects = (await filterNoticeEligibleProjects(
      supabase as any,
      projects as any[],
      cfg.min_days_since_payment,
    )) as { id: string; name: string }[];
    if (eligibleProjects.length === 0) {
      return { thresholdHours: threshold, projects: [] as ProjectNotice[] };
    }

    const projectIds = eligibleProjects.map((p) => p.id);

    // Projekt som redan har automatisk utcheckning påslagen någon dag – hoppa över dem.
    const { data: autoRows } = await supabase
      .from("project_auto_checkout")
      .select("project_id, enabled")
      .in("project_id", projectIds)
      .eq("enabled", true);
    const autoEnabled = new Set((autoRows ?? []).map((r) => r.project_id));

    const candidates = eligibleProjects.filter((p) => !autoEnabled.has(p.id));
    if (candidates.length === 0) {
      return { thresholdHours: threshold, projects: [] as ProjectNotice[] };
    }

    const since = new Date(Date.now() - 45 * 86_400_000).toISOString();
    const { data: rows } = await supabase
      .from("check_ins")
      .select("project_id, employee_id, type, ts")
      .in(
        "project_id",
        candidates.map((p) => p.id),
      )
      .gte("ts", since)
      .order("ts", { ascending: false });

    const latest = new Map<string, { projectId: string; type: string; ts: string }>();
    for (const r of rows ?? []) {
      const key = `${r.project_id}:${r.employee_id}`;
      if (latest.has(key)) continue; // redan senaste (sorterat fallande)
      latest.set(key, { projectId: r.project_id, type: r.type, ts: r.ts });
    }

    const cutoff = Date.now() - threshold * 3_600_000;
    const perProject = new Map<string, { people: number; maxHours: number }>();
    for (const entry of latest.values()) {
      if (entry.type !== "in") continue;
      const ts = new Date(entry.ts).getTime();
      if (!Number.isFinite(ts) || ts > cutoff) continue;
      const hours = Math.floor((Date.now() - ts) / 3_600_000);
      const current = perProject.get(entry.projectId) ?? { people: 0, maxHours: 0 };
      perProject.set(entry.projectId, {
        people: current.people + 1,
        maxHours: Math.max(current.maxHours, hours),
      });
    }

    const result: ProjectNotice[] = candidates
      .filter((p) => perProject.has(p.id))
      .map((p) => ({
        projectId: p.id,
        projectName: p.name,
        people: perProject.get(p.id)!.people,
        maxHours: perProject.get(p.id)!.maxHours,
      }))
      .sort((a, b) => b.maxHours - a.maxHours);

    return { thresholdHours: threshold, projects: result };
  });
