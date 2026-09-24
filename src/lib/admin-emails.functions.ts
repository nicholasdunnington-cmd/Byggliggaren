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

    // Latest status per message_id (dedupe) + flags aggregated over all rows
    const { data: logs, error } = await supabaseAdmin
      .from("email_send_log")
      .select("id,message_id,template_name,recipient_email,status,error_message,created_at")
      .order("created_at", { ascending: false })
      .limit(2000);
    if (error) throw new Error(error.message);

    const FAILED = ["failed", "dlq"];
    const flagsByKey = new Map<
      string,
      { opened: boolean; opened_at: string | null; clicked: boolean; clicked_at: string | null; bounced: boolean; bounce_reason: string | null; failed: boolean }
    >();
    for (const row of (logs ?? []) as Array<any>) {
      const key = row.message_id ?? row.id;
      const f =
        flagsByKey.get(key) ??
        {
          opened: false,
          opened_at: null,
          clicked: false,
          clicked_at: null,
          bounced: false,
          bounce_reason: null,
          failed: false,
        };
      if (row.status === "opened") {
        f.opened = true;
        if (!f.opened_at || row.created_at < f.opened_at) f.opened_at = row.created_at;
      }
      if (row.status === "clicked") {
        f.clicked = true;
        if (!f.clicked_at || row.created_at < f.clicked_at) f.clicked_at = row.created_at;
      }
      if (row.status === "bounced" || row.status === "complained") {
        f.bounced = true;
        f.bounce_reason = f.bounce_reason ?? row.error_message ?? row.status;
      }
      if (FAILED.includes(row.status)) f.failed = true;
      flagsByKey.set(key, f);
    }

    // Load suppressed (unsubscribed) emails once to flag recipients.
    const { data: suppressedRows } = await supabaseAdmin
      .from("suppressed_emails")
      .select("email");
    const suppressedSet = new Set<string>(
      ((suppressedRows ?? []) as Array<{ email: string }>).map((r) =>
        (r.email ?? "").toLowerCase(),
      ),
    );

    // Primary row per email = latest delivery status (ignore engagement rows)
    const seen = new Set<string>();
    const dedup: Array<any> = [];
    const engagement = new Set(["opened", "clicked"]);
    for (const row of (logs ?? []) as Array<any>) {
      const key = row.message_id ?? row.id;
      if (seen.has(key) || engagement.has(row.status)) continue;
      seen.add(key);
      dedup.push({ ...row, ...(flagsByKey.get(key) ?? {}) });
    }
    for (const row of (logs ?? []) as Array<any>) {
      const key = row.message_id ?? row.id;
      if (seen.has(key)) continue;
      seen.add(key);
      dedup.push({ ...row, ...(flagsByKey.get(key) ?? {}) });
    }
    for (const row of dedup) {
      row.unsubscribed = suppressedSet.has((row.recipient_email ?? "").toLowerCase());
    }
    dedup.sort((a, b) => b.created_at.localeCompare(a.created_at));

    // Daily totals last 7 days (deduped by message_id)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    const { data: recent } = await supabaseAdmin
      .from("email_send_log")
      .select("id,message_id,status,created_at")
      .gte("created_at", sevenDaysAgo.toISOString())
      .order("created_at", { ascending: false })
      .limit(5000);

    const dayMap = new Map<string, { total: number; sent: number; failed: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      dayMap.set(d.toLocaleDateString("sv-SE"), { total: 0, sent: 0, failed: 0 });
    }
    const seenMsg = new Map<string, { status: string | null; day: string }>();
    for (const row of (recent ?? []) as Array<any>) {
      const key = row.message_id ?? row.id;
      const day = new Date(row.created_at).toLocaleDateString("sv-SE");
      const prev = seenMsg.get(key);
      const rank = (s: string | null) =>
        ({ opened: 5, sent: 4, dlq: 3, failed: 3, bounced: 3, complained: 3, suppressed: 2, pending: 1 })[
          s ?? ""
        ] ?? 0;
      if (!prev || rank(row.status) > rank(prev.status)) {
        seenMsg.set(key, { status: row.status, day: prev?.day ?? day });
      }
    }
    for (const { status, day } of seenMsg.values()) {
      const bucket = dayMap.get(day);
      if (!bucket) continue;
      bucket.total += 1;
      if (status === "sent" || status === "opened") bucket.sent += 1;
      else if (["failed", "dlq", "bounced", "complained"].includes(status ?? "")) bucket.failed += 1;
    }
    const daily = Array.from(dayMap.entries()).map(([date, v]) => ({ date, ...v }));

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
      daily,
      planned,
      window: {
        scheduledMin: targetSendMin.toISOString(),
        scheduledMax: targetSendMax.toISOString(),
      },
    };
  });

export const adminScheduledEmailQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("scheduled_email_queue_counts");
    if (error) throw new Error(error.message);
    const days = ((data ?? []) as Array<{ send_day: string; queued: number }>).map((r) => ({
      date: r.send_day,
      queued: Number(r.queued),
    }));
    return { days, total: days.reduce((s, d) => s + d.queued, 0) };
  });
