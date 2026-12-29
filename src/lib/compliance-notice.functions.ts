import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ComplianceGap = {
  projectId: string;
  projectName: string;
  /** Saknade projektuppgifter, t.ex. "organisationsnummer". */
  missingFields: string[];
  /** Antal arbetare utan personnummer. */
  missingPersonalNumbers: number;
};

const FIELD_LABELS: Record<string, string> = {
  org_nr: "organisationsnummer",
  byggherre: "byggherre",
  huvudentreprenor: "huvudentreprenör",
  skv_id: "registrerat Skatteverket-id",
};

function isBlank(value: unknown) {
  return typeof value !== "string" || value.trim().length === 0;
}

/**
 * Hittar aktiva projekt (som användaren äger) där uppgifter som Skatteverket
 * kräver vid kontroll saknas: organisationsnummer, byggherre, huvudentreprenör,
 * registrerat Skv-id samt personnummer på arbetare.
 */
export const getComplianceNotice = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { loadNoticeSettings, resolveNoticeSite } = await import("@/lib/notice-settings.server");
    const { noticeForSite } = await import("@/lib/notice-settings");
    const cfg = noticeForSite(await loadNoticeSettings(), "compliance", resolveNoticeSite(null));
    if (!cfg.enabled) return { projects: [] as ComplianceGap[] };

    const { data: projects } = await supabase
      .from("projects")
      .select("id, name, org_nr, byggherre, huvudentreprenor, skv_id, start_date, created_at")
      .eq("owner_id", userId)
      .eq("active", true);

    if (!projects || projects.length === 0) return { projects: [] as ComplianceGap[] };

    // Visa inget förrän projektet kommit igång och det gått 2 veckor sedan betalning.
    const { filterNoticeEligibleProjects } = await import("@/lib/notice-eligibility.server");
    const eligible = await filterNoticeEligibleProjects(supabase as any, projects as any[], cfg.min_days_since_payment);
    if (eligible.length === 0) return { projects: [] as ComplianceGap[] };

    const projectIds = eligible.map((p: any) => p.id as string);

    const { data: companies } = await supabase
      .from("companies")
      .select("id, project_id")
      .in("project_id", projectIds);

    const companyToProject = new Map<string, string>();
    for (const c of companies ?? []) companyToProject.set(c.id, c.project_id);

    const missingPnPerProject = new Map<string, number>();
    if (companyToProject.size > 0) {
      const { data: employees } = await supabase
        .from("employees")
        .select("id, company_id, personal_number")
        .in("company_id", Array.from(companyToProject.keys()));
      for (const e of employees ?? []) {
        if (!isBlank(e.personal_number)) continue;
        const pid = companyToProject.get(e.company_id);
        if (!pid) continue;
        missingPnPerProject.set(pid, (missingPnPerProject.get(pid) ?? 0) + 1);
      }
    }

    const gaps: ComplianceGap[] = [];
    for (const p of eligible as any[]) {
      const missingFields = Object.keys(FIELD_LABELS)
        .filter((key) => isBlank((p as unknown as Record<string, unknown>)[key]))
        .map((key) => FIELD_LABELS[key]!);
      const missingPersonalNumbers = missingPnPerProject.get(p.id) ?? 0;
      if (missingFields.length === 0 && missingPersonalNumbers === 0) continue;
      gaps.push({
        projectId: p.id,
        projectName: p.name,
        missingFields,
        missingPersonalNumbers,
      });
    }

    gaps.sort(
      (a, b) =>
        b.missingFields.length + (b.missingPersonalNumbers > 0 ? 1 : 0) -
        (a.missingFields.length + (a.missingPersonalNumbers > 0 ? 1 : 0)),
    );

    return { projects: gaps };
  });
