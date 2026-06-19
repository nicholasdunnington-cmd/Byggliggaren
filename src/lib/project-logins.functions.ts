import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const logProjectVisit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string }) => {
    if (!data?.projectId) throw new Error("Missing projectId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Dedupe: skip if same user has logged this project in the last 30 minutes
    const since = new Date(Date.now() - 30 * 60_000).toISOString();
    const { data: recent } = await supabase
      .from("project_logins")
      .select("id")
      .eq("project_id", data.projectId)
      .eq("user_id", userId)
      .gte("ts", since)
      .limit(1);
    if (recent && recent.length > 0) return { ok: true, deduped: true };
    const { error } = await supabase
      .from("project_logins")
      .insert({ project_id: data.projectId, user_id: userId });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  });
