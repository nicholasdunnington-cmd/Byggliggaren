import { supabase } from "@/integrations/supabase/client";
import { getSiteBrand } from "@/lib/site-brand";
import { startsOnMyShifts } from "@/lib/project-start";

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
 * projektlistan där projektet skapas först. Restaurangboken: personal utan
 * egen verksamhet landar på Mina pass.
 */
export async function resolvePostLoginTarget(): Promise<
  { to: "/admin/analytics" }
  | { to: "/projekt" }
  | { to: "/mina-pass" }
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

  if (readPostLoginIntent() !== "fortnox") {
    if (user && getSiteBrand() === "personalloggen") {
      try {
        // Inbjudningar hämtas först, så att en nyinbjuden chef räknas som ansvarig.
        await supabase.rpc("claim_project_invites");
        const [{ data: projects }, { data: staff }] = await Promise.all([
          supabase.from("projects").select("id").limit(1),
          supabase.rpc("my_employee_ids"),
        ]);
        if (projects && startsOnMyShifts({ brand: "personalloggen", projectCount: projects.length, staffCount: (staff ?? []).length })) {
          return { to: "/mina-pass" };
        }
      } catch {
        /* vid fel: vanliga startsidan */
      }
    }
    return { to: "/projekt" };
  }
  const { data } = await supabase
    .from("projects")
    .select("id, created_at")
    .order("created_at", { ascending: false })
    .limit(1);
  clearPostLoginIntent();
  const id = data?.[0]?.id;
  return id ? { to: "/projects/$id/fortnox", params: { id } } : { to: "/projekt" };
}
