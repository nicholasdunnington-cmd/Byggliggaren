export async function assertAdminUser(supabase: any) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}
