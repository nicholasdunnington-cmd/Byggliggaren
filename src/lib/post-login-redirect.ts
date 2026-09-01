import { supabase } from "@/integrations/supabase/client";

const KEY = "bl-post-login-intent";

export function setPostLoginIntent(intent: "fortnox") {
  try {
    window.sessionStorage.setItem(KEY, intent);
  } catch {
    /* ignore */
  }
}

export function readPostLoginIntent(): string | null {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearPostLoginIntent() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Vart användaren ska landa efter inloggning. Superadmin landar direkt på
 * besöksstatistiken i admin. Med Fortnox-avsikt går vi direkt till projektets
 * Integrationspartners-flik om ett projekt redan finns, annars till
 * projektlistan där projektet skapas först.
 */
export async function resolvePostLoginTarget(): Promise<
  { to: "/admin/analytics" }
  | { to: "/projekt" }
  | { to: "/projects/$id/fortnox"; params: { id: string } }
> {
  // Superadmin → besöksstatistik först.
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: role } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (role) return { to: "/admin/analytics" };
  }

  if (readPostLoginIntent() !== "fortnox") return { to: "/projekt" };
  const { data } = await supabase
    .from("projects")
    .select("id, created_at")
    .order("created_at", { ascending: false })
    .limit(1);
  clearPostLoginIntent();
  const id = data?.[0]?.id;
  return id ? { to: "/projects/$id/fortnox", params: { id } } : { to: "/projekt" };
}
