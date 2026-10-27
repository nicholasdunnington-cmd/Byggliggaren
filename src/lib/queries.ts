import { supabase } from "@/integrations/supabase/client";
import { getSiteBrand } from "@/lib/site-brand";
import { fetchAnalyticsRows } from "./analytics-pagination";

/** Varje sajt visar bara sina egna projekt (Byggliggaren, Pizzaregistret, restaurangboken.se). */
const currentBrand = () => getSiteBrand();

export async function fetchProjects() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return [];
  // Claim any pending invitations first so shared projects become visible.
  try {
    await supabase.rpc("claim_project_invites");
  } catch {
    /* non-fatal */
  }
  // No owner filter: RLS returns owned projects plus projects shared with the
  // user (co-admins and read-only viewers such as byggherre).
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("site_brand", currentBrand())
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchProject(id: string) {
  const { data, error } = await supabase.from("projects").select("*").eq("id", id).single();
  if (error) throw error;
  if ((data as { site_brand?: string }).site_brand !== currentBrand()) {
    // Projekt från den andra sajten visas bara för superadmin.
    const { data: { user } } = await supabase.auth.getUser();
    const { data: role } = user
      ? await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle()
      : { data: null };
    if (!role) throw new Error("Project not found");
  }
  return data;
}

export async function fetchProjectByToken(token: string) {
  const { data, error } = await supabase.rpc("get_project_by_token", { _token: token });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("Project not found");
  return row;
}

export async function fetchCompanies(projectId: string) {
  const { data, error } = await supabase
    .from("companies")
    .select("*")
    .eq("project_id", projectId)
    .order("name");
  if (error) throw error;
  return data;
}

export async function fetchEmployees(projectId: string) {
  const { data, error } = await supabase
    .from("employees")
    .select("*, companies!inner(id, name, project_id)")
    .eq("companies.project_id", projectId)
    .order("name");
  if (error) throw error;
  return data;
}

export async function fetchCheckIns(projectId: string) {
  const { data, error } = await fetchAnalyticsRows<any>((from, to) => supabase
    .from("check_ins")
    .select("*, employees(name, role, phone, personal_number, companies(name, org_nr))")
    .eq("project_id", projectId)
    .order("ts", { ascending: false }).order("id")
    .range(from, to));
  if (error) throw error;
  return data;
}

/** Revisionslogg för projektets stämplingar – används som rättelser i SKV-XML. */
export async function fetchCheckInAudits(projectId: string) {
  const { data, error } = await fetchAnalyticsRows<any>((from, to) => supabase
    .from("check_in_audits" as any)
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true }).order("id")
    .range(from, to));
  if (error) throw error;
  const rows = (data ?? []) as any[];
  const editorIds = [...new Set(rows.map((r) => r.edited_by).filter(Boolean))];
  let names = new Map<string, { full_name: string | null; email: string | null }>();
  if (editorIds.length) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", editorIds);
    names = new Map((profiles ?? []).map((p) => [p.id, { full_name: p.full_name, email: p.email }]));
  }
  return rows.map((r) => ({
    ...r,
    editor_name: names.get(r.edited_by)?.full_name ?? names.get(r.edited_by)?.email ?? null,
    editor_identity: names.get(r.edited_by)?.email ?? null,
  }));
}

export type PreviousTeamCompany = {
  id: string;
  name: string;
  org_nr: string | null;
  contact_person: string | null;
  phone: string | null;
  type: string | null;
  project_name: string;
  employees: {
    id: string;
    name: string;
    role: string | null;
    personal_number: string | null;
    phone: string | null;
    email: string | null;
  }[];
};

/** Companies + employees registered on the user's OTHER projects, for re-use. */
export async function fetchPreviousTeam(excludeProjectId: string): Promise<PreviousTeamCompany[]> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return [];

  const { data: projects, error: pErr } = await supabase
    .from("projects")
    .select("id, name")
    .eq("owner_id", session.user.id)
    .eq("site_brand", currentBrand());
  if (pErr) throw pErr;

  const others = (projects ?? []).filter((p) => p.id !== excludeProjectId);
  if (others.length === 0) return [];

  const { data, error } = await supabase
    .from("companies")
    .select("id, name, org_nr, contact_person, phone, type, project_id, employees(id, name, role, personal_number, phone, email)")
    .in("project_id", others.map((p) => p.id))
    .order("name");
  if (error) throw error;

  const names = new Map(others.map((p) => [p.id, p.name]));
  const seen = new Set<string>();
  const out: PreviousTeamCompany[] = [];
  for (const c of (data ?? []) as any[]) {
    const key = (c.org_nr?.trim() || c.name.trim().toLowerCase());
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: c.id,
      name: c.name,
      org_nr: c.org_nr,
      contact_person: c.contact_person,
      phone: c.phone,
      type: c.type,
      project_name: names.get(c.project_id) ?? "",
      employees: (c.employees ?? []).sort((a: any, b: any) => a.name.localeCompare(b.name, "sv")),
    });
  }
  return out;
}
