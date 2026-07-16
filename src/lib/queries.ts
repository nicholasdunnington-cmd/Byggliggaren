import { supabase } from "@/integrations/supabase/client";

export async function fetchProjects() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return [];
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("owner_id", session.user.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function fetchProject(id: string) {
  const { data, error } = await supabase.from("projects").select("*").eq("id", id).single();
  if (error) throw error;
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
  const { data, error } = await supabase
    .from("check_ins")
    .select("*, employees(name, role, companies(name))")
    .eq("project_id", projectId)
    .order("ts", { ascending: false })
    .limit(1000);
  if (error) throw error;
  return data;
}
