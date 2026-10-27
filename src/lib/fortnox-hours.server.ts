// Server-only: read check-ins for a project/period and turn them into worked hours.
import { computeHours, groupByCompany, type CheckInEvent, type EmployeeInfo } from "./hours";
import { loadAttendance } from "./attendance-data";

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

  const [report, { data: employees, error: e2 }] = await Promise.all([
    loadAttendance(supabase, projectId),
    supabase
      .from("employees")
      .select("id, name, personal_number, companies!inner(name, org_nr, project_id)")
      .eq("companies.project_id", projectId),
  ]);
  if (e2) throw new Error(e2.message);
  if (report.issues.some(i => i.blocking && !i.reviewed && i.date >= from && i.date <= to)) throw new Error("Granska avvikande pass under Arbetade timmar innan löneunderlaget exporteras.");

  const empInfo: EmployeeInfo[] = ((employees ?? []) as any[]).map((e) => ({
    id: e.id,
    name: e.name,
    personal_number: e.personal_number ?? null,
    company_name: e.companies?.name ?? "",
    company_org_nr: e.companies?.org_nr ?? null,
  }));

  const rows = computeHours(report.safeEvents as CheckInEvent[], empInfo).map(e => {
    const days = e.days.filter(d => d.date >= from && d.date <= to);
    return { ...e, days, total: Math.round(days.reduce((s,d) => s+d.hours,0)*100)/100 };
  }).filter(e => e.days.length > 0);
  return {
    projectName: project.name,
    employees: rows,
    companies: groupByCompany(rows),
    total: rows.reduce((s, r) => s + r.total, 0),
  };
}
