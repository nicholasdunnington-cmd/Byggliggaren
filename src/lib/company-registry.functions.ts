import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { RegistryCheck } from "@/lib/company-registry";

/**
 * Automatic registry check of the project's companies (F-skatt, activity, Bolagsverket status) via SCB:s
 * företagsregister. Construction projects only; callers must be able to manage the project's companies.
 */
export const checkProjectCompanies = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ projectId: z.string().uuid(), recheckCompanyId: z.string().uuid().optional() }))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: project, error } = await sb.from("projects").select("id,site_brand").eq("id", data.projectId).maybeSingle();
    if (error || !project || project.site_brand !== "byggliggaren") return { checks: [] as RegistryCheck[] };
    const { data: member } = await sb.rpc("is_project_member", { _user: context.userId, _project: data.projectId });
    const { data: companies } = await sb.from("companies").select("id,org_nr").eq("project_id", data.projectId).limit(500);
    if (member === true && companies?.length) {
      const { refreshRegistryChecks } = await import("@/lib/company-registry.server");
      await refreshRegistryChecks(data.projectId, companies, data.recheckCompanyId ? [data.recheckCompanyId] : []);
    }
    const { data: checks } = await sb.from("company_registry_checks")
      .select("company_id,status,registered_name,warnings,notes,checked_at,companies(name)").eq("project_id", data.projectId);
    return {
      checks: (checks ?? []).map(({ companies: co, ...c }: any) => ({ ...c, company_name: co?.name ?? null })) as RegistryCheck[],
    };
  });
