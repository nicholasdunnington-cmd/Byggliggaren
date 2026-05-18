import { supabase } from "@/integrations/supabase/client";

export async function fetchProjects() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("owner_id", user.id)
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
  const { data, error } = await supabase
    .from("projects")
    .select("id, name, address, qr_token, active")
    .eq("qr_token", token)
    .single();
  if (error) throw error;
  return data;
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
