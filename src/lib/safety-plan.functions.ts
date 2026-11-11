import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const workerInput = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/), employeeId: z.string().uuid() });

export const prepareSafetyPlan = createServerFn({ method: "POST" }).inputValidator(workerInput).handler(async ({ data }) => {
  const { resolvePlan } = await import("./safety-plan.server");
  const { sb, project, plan } = await resolvePlan(data.token, data.employeeId);
  if (!plan) return { required: false, accepted: false, filename: "", version: "" };
  const { data: accepted, error } = await sb.from("safety_plan_acceptances").select("id").eq("project_id", project.id).eq("employee_id", data.employeeId).eq("document_version", plan.storage_path).maybeSingle();
  if (error) throw new Error("Kunde inte kontrollera godkännandet");
  return { required: true, accepted: Boolean(accepted), filename: plan.original_filename || "Arbetsmiljöplan", version: plan.storage_path as string };
});

export const openSafetyPlan = createServerFn({ method: "POST" }).inputValidator(workerInput).handler(async ({ data }) => {
  const { resolvePlan, planSession } = await import("./safety-plan.server");
  const { project, plan } = await resolvePlan(data.token, data.employeeId);
  if (!plan) throw new Error("Inget godkännandekrav är aktiverat");
  const { signedUrl } = await import("./documents.server");
  const url = await signedUrl(plan.storage_path, 300);
  const session = await planSession(project.id);
  await session.update({ employeeId: data.employeeId, version: plan.storage_path, expires: Date.now() + 900_000 });
  return { url, version: plan.storage_path as string };
});

export const acceptSafetyPlan = createServerFn({ method: "POST" }).inputValidator(workerInput.extend({ version: z.string().min(1).max(1000), accepted: z.literal(true) })).handler(async ({ data }) => {
  const { resolvePlan, assertPlanChallenge } = await import("./safety-plan.server");
  const { sb, project, employee, plan } = await resolvePlan(data.token, data.employeeId);
  if (!plan || plan.storage_path !== data.version) throw new Error("Planen har ändrats. Öppna och godkänn den aktuella planen.");
  await assertPlanChallenge(project.id, data.employeeId, data.version);
  const { error } = await sb.from("safety_plan_acceptances").insert({ project_id: project.id, employee_id: data.employeeId, employee_name: employee.name, company_name: employee.companies.name, document_id: plan.id, document_version: plan.storage_path, document_filename: plan.original_filename || "Arbetsmiljöplan" });
  if (error && error.code !== "23505") throw new Error("Kunde inte spara godkännandet");
  return { ok: true };
});

async function assertProjectAdmin(sb: any, userId: string, projectId: string) {
  const { data, error } = await sb.rpc("is_project_attendance_admin", { _user: userId, _project: projectId });
  if (error || data !== true) throw new Error("Endast projektadministratörer har behörighet");
}

export const projectSafetyPlanOverview = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ projectId: z.string().uuid(), page: z.number().int().min(0).default(0) })).handler(async ({ data, context }) => {
  await assertProjectAdmin(context.supabase, context.userId, data.projectId);
  const { admin } = await import("./documents.server");
  const sb = await admin();
  const { data: project, error } = await sb.from("projects").select("safety_plan_required,documents_addon_active,site_brand").eq("id", data.projectId).single();
  if (error || project.site_brand !== "byggliggaren") throw new Error("Endast Byggliggarens projekt");
  const [{ data: plan }, { data: rows, error: rowsError, count }] = await Promise.all([
    sb.from("project_documents").select("storage_path,original_filename").eq("project_id", data.projectId).eq("document_type", "arbetsmiljoplan").is("subcontractor_id", null).maybeSingle(),
    context.supabase.from("safety_plan_acceptances").select("id,employee_name,company_name,document_filename,document_version,accepted_at", { count: "exact" }).eq("project_id", data.projectId).order("accepted_at", { ascending: false }).order("id", { ascending: false }).range(data.page * 25, data.page * 25 + 24),
  ]);
  if (rowsError) throw new Error("Kunde inte hämta godkännanden");
  return { required: project.safety_plan_required as boolean, addonActive: project.documents_addon_active as boolean, filename: (plan?.original_filename || "") as string, version: (plan?.storage_path || "") as string, rows: rows ?? [], count: count ?? 0 };
});

export const projectSetSafetyPlanRequired = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ projectId: z.string().uuid(), required: z.boolean() })).handler(async ({ data, context }) => {
  await assertProjectAdmin(context.supabase, context.userId, data.projectId);
  const sb = context.supabase;
  const { data: project } = await sb.from("projects").select("site_brand,documents_addon_active").eq("id", data.projectId).single();
  if (project?.site_brand !== "byggliggaren" || (data.required && !project.documents_addon_active)) throw new Error("Aktivera dokumenttillägget på byggprojektet först");
  const { error } = await sb.from("projects").update({ safety_plan_required: data.required }).eq("id", data.projectId);
  if (error) throw new Error(error.message);
  return { ok: true };
});
export const projectSafetyPlanReport = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ projectId: z.string().uuid() })).handler(async ({ data, context }) => {
  await assertProjectAdmin(context.supabase, context.userId, data.projectId);
  const { admin } = await import("./documents.server");
  const sb = await admin();
  const { data: project, error } = await sb.from("projects").select("name,address,city,safety_plan_required,site_brand").eq("id", data.projectId).single();
  if (error || project.site_brand !== "byggliggaren") throw new Error("Endast Byggliggarens projekt");
  const { data: plan } = await sb.from("project_documents").select("storage_path,original_filename").eq("project_id", data.projectId).eq("document_type", "arbetsmiljoplan").is("subcontractor_id", null).maybeSingle();
  const rows: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data: batch, error: e } = await context.supabase.from("safety_plan_acceptances").select("employee_name,company_name,document_filename,document_version,accepted_at").eq("project_id", data.projectId).order("accepted_at", { ascending: true }).order("id", { ascending: true }).range(from, from + 999);
    if (e) throw new Error("Kunde inte hämta godkännanden");
    rows.push(...(batch ?? []));
    if (!batch || batch.length < 1000) break;
  }
  return { projectName: project.name as string, address: [project.address, project.city].filter(Boolean).join(", "), filename: (plan?.original_filename || "") as string, version: (plan?.storage_path || "") as string, required: project.safety_plan_required as boolean, rows };
});
