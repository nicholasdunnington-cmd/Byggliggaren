import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}

export const adminListEmailActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Latest status per message_id (dedupe)
    const { data: logs, error } = await supabaseAdmin
      .from("email_send_log")
      .select("id,message_id,template_name,recipient_email,status,error_message,created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);

    const seen = new Set<string>();
    const dedup: typeof logs = [] as any;
    for (const row of logs ?? []) {
      const key = (row as any).message_id ?? (row as any).id;
      if (seen.has(key)) continue;
      seen.add(key);
      dedup.push(row);
    }

    // Planned activation reminders: users signed up within last 48h without active project,
    // not already sent.
    const now = Date.now();
    const windowStart = new Date(now - 48 * 60 * 60 * 1000).toISOString();
    const targetSendMin = new Date(now - 36 * 60 * 60 * 1000);
    const targetSendMax = new Date(now + 12 * 60 * 60 * 1000);

    const { data: usersResp } = await (supabaseAdmin.auth.admin as any).listUsers({
      page: 1,
      perPage: 1000,
    });
    const recentUsers = ((usersResp?.users ?? []) as Array<any>).filter(
      (u) => u.email && u.created_at && new Date(u.created_at).toISOString() >= windowStart,
    );

    const planned: Array<{
      user_id: string;
      email: string;
      created_at: string;
      scheduled_for: string;
      status: "planned" | "already_active" | "already_sent" | "suppressed";
    }> = [];

    for (const u of recentUsers) {
      const scheduledFor = new Date(new Date(u.created_at).getTime() + 24 * 60 * 60 * 1000);

      const [{ data: activeProjects }, { data: existingLog }, { data: suppressed }] =
        await Promise.all([
          supabaseAdmin.from("projects").select("id").eq("owner_id", u.id).eq("active", true).limit(1),
          supabaseAdmin
            .from("email_send_log")
            .select("status")
            .eq("message_id", `activation-reminder-${u.id}`)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabaseAdmin
            .from("suppressed_emails")
            .select("id")
            .eq("email", (u.email as string).toLowerCase())
            .maybeSingle(),
        ]);

      let status: "planned" | "already_active" | "already_sent" | "suppressed" = "planned";
      if (activeProjects && activeProjects.length > 0) status = "already_active";
      else if (existingLog && existingLog.status !== "failed") status = "already_sent";
      else if (suppressed) status = "suppressed";

      planned.push({
        user_id: u.id,
        email: u.email,
        created_at: u.created_at,
        scheduled_for: scheduledFor.toISOString(),
        status,
      });
    }

    planned.sort((a, b) => a.scheduled_for.localeCompare(b.scheduled_for));

    return {
      logs: dedup,
      planned,
      window: {
        scheduledMin: targetSendMin.toISOString(),
        scheduledMax: targetSendMax.toISOString(),
      },
    };
  });
