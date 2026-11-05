import { getRequestUrl, useSession } from "@tanstack/react-start/server";
import { requiresSafetyPlan, matchesPlanChallenge } from "./safety-plan";

export async function planSession(projectId: string) {
  const password = process.env['WORKER_ACCESS_SESSION_SECRET'];
  if (!password) throw new Error("Arbetaråtkomst är inte konfigurerad");
  return useSession<{ employeeId?: string; version?: string; expires?: number }>({
    name: `plan-${projectId}`, password, maxAge: 900,
    cookie: { httpOnly: true, secure: new URL(getRequestUrl()).protocol === "https:", sameSite: "lax", path: "/" },
  });
}

export async function resolvePlan(token: string, employeeId: string) {
  const { admin } = await import("./documents.server");
  const sb = await admin();
  const { data: project, error } = await sb.from("projects").select("id,active,site_brand,documents_addon_active,safety_plan_required").eq("qr_token", token).maybeSingle();
  if (error || !project?.active) throw new Error("Projektet är inte aktivt");
  const { data: employee, error: empError } = await sb.from("employees").select("id,name,companies!inner(project_id,name)").eq("id", employeeId).eq("companies.project_id", project.id).maybeSingle();
  if (empError || !employee) throw new Error("Personen tillhör inte projektet");
  if (!requiresSafetyPlan(project)) return { sb, project, employee, plan: null };
  const { data: plan, error: planError } = await sb.from("project_documents").select("id,storage_path,original_filename").eq("project_id", project.id).eq("document_type", "arbetsmiljoplan").is("subcontractor_id", null).maybeSingle();
  if (planError || !plan?.storage_path) throw new Error("Arbetsmiljöplanen saknas. Kontakta projektansvarig.");
  return { sb, project, employee, plan };
}

export async function assertPlanChallenge(projectId: string, employeeId: string, version: string) {
  const session = await planSession(projectId);
  if (!matchesPlanChallenge(session.data, employeeId, version, Date.now())) throw new Error("Öppna arbetsmiljöplanen igen innan du godkänner.");
}