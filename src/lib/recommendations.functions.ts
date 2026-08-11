import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Creates a recommendation row and returns data needed to send the email. */
export const createRecommendation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { recipientEmail: string }) => {
    const email = String(data?.recipientEmail ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      throw new Error("Ogiltig e-postadress");
    }
    return { recipientEmail: email };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Only customers with at least one activated project may recommend.
    const { data: activeProjects } = await supabase
      .from("projects")
      .select("id")
      .eq("owner_id", userId)
      .eq("active", true)
      .limit(1);
    if (!activeProjects || activeProjects.length === 0) {
      throw new Error("Du behöver ha ett aktiverat projekt för att kunna rekommendera.");
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("email, full_name")
      .eq("id", userId)
      .maybeSingle();

    const senderEmail = (profile?.email ?? (context.claims as any)?.email ?? "") as string;
    const senderName = (profile?.full_name || senderEmail.split("@")[0] || "En kollega") as string;

    const { data: row, error } = await supabase
      .from("recommendations")
      .insert({
        sender_user_id: userId,
        sender_email: senderEmail,
        sender_name: senderName,
        recipient_email: data.recipientEmail,
      })
      .select("id, token")
      .single();
    if (error) throw new Error(error.message);

    return { id: row.id, token: row.token, senderName, recipientEmail: data.recipientEmail };
  });

/** Whether the signed-in user has at least one activated project. */
export const hasActivatedProject = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("projects")
      .select("id")
      .eq("owner_id", context.userId)
      .eq("active", true)
      .limit(1);
    return { hasActive: !!data && data.length > 0 };
  });

/** Super admin: list all recommendations with visit info. */
export const adminListRecommendations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!isAdmin) throw new Error("Forbidden");

    const { data, error } = await context.supabase
      .from("recommendations")
      .select(
        "id, sender_email, sender_name, recipient_email, visit_count, first_visit_at, last_visit_at, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) throw new Error(error.message);
    return { rows: data ?? [] };
  });
