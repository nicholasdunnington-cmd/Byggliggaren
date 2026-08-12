// Server-only: read check-ins for a project/period and turn them into worked hours.
import { computeHours, groupByCompany, type CheckInEvent, type EmployeeInfo } from "./hours";

type Db = { from: (table: string) => any };

export async function assertProjectAccess(supabase: Db, projectId: string) {
  const { data, error } = await supabase
    .from("projects")
    .select("id, name, owner_id")
    .eq("id", projectId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Projektet hittades inte eller du saknar behörighet.");
  return data as { id: string; name: string; owner_id: string | null };
}

export async function loadProjectHours(supabase: Db, projectId: string, from: string, to: string) {
  const project = await assertProjectAccess(supabase, projectId);

  const fromIso = new Date(`${from}T00:00:00+02:00`).toISOString();
  const toIso = new Date(`${to}T23:59:59+02:00`).toISOString();

  const [{ data: events, error: e1 }, { data: employees, error: e2 }] = await Promise.all([
    supabase
      .from("check_ins")
      .select("employee_id, type, ts")
      .eq("project_id", projectId)
      .gte("ts", fromIso)
      .lte("ts", toIso)
      .order("ts", { ascending: true })
      .limit(10000),
    supabase
      .from("employees")
      .select("id, name, personal_number, companies!inner(name, org_nr, project_id)")
      .eq("companies.project_id", projectId),
  ]);
  if (e1) throw new Error(e1.message);
  if (e2) throw new Error(e2.message);

  const empInfo: EmployeeInfo[] = ((employees ?? []) as any[]).map((e) => ({
    id: e.id,
    name: e.name,
    personal_number: e.personal_number ?? null,
    company_name: e.companies?.name ?? "",
    company_org_nr: e.companies?.org_nr ?? null,
  }));

  const rows = computeHours((events ?? []) as CheckInEvent[], empInfo);
  return {
    projectName: project.name,
    employees: rows,
    companies: groupByCompany(rows),
    total: rows.reduce((s, r) => s + r.total, 0),
  };
}
