import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { isHarmlessError } from "@/lib/error-log-policy";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) throw new Error("Forbidden");
}

export const logClientError = createServerFn({ method: "POST" })
  .inputValidator((data: {
    message: string;
    stack?: string | null;
    path?: string | null;
    source?: string | null;
    reason?: string | null;
  }) => ({
    message: String(data.message ?? "").slice(0, 4000),
    stack: data.stack ? String(data.stack).slice(0, 8000) : null,
    path: data.path ? String(data.path).slice(0, 500) : null,
    source: data.source ? String(data.source).slice(0, 100) : null,
    reason: data.reason ? String(data.reason).slice(0, 1000) : null,
  }))
  .handler(async ({ data }) => {
    const user_agent = getRequestHeader("user-agent") ?? null;
    if (!data.message || isHarmlessError({ ...data, user_agent })) return { ok: true };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let user_id: string | null = null;
    let user_email: string | null = null;
    try {
      const authHeader = getRequestHeader("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        const token = authHeader.replace("Bearer ", "");
        const sb = createClient<Database>(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_PUBLISHABLE_KEY!,
          { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
        );
        const { data: claimRes } = await sb.auth.getClaims(token);
        if (claimRes?.claims?.sub) {
          user_id = claimRes.claims.sub;
          user_email = (claimRes.claims as any).email ?? null;
        }
      }
    } catch {
      /* unauthenticated visitor – fine */
    }

    const row = {
      user_id,
      user_email,
      path: data.path,
      source: data.source,
      message: data.message,
      reason: data.reason,
      stack: data.stack,
      user_agent,
    };
    const { data: saved } = await supabaseAdmin.from("error_logs").insert(row).select("id").maybeSingle();
    const { alertIfCritical } = await import("@/lib/error-alert.server");
    await alertIfCritical({ ...row, id: saved?.id ?? null });
    return { ok: true };
  });

export const adminListErrorLogs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("error_logs")
      .select("id,ts,user_id,user_email,path,source,message,reason,stack,user_agent,resolved_at,resolved_by")
      .order("ts", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return (data ?? []).filter((row) => !isHarmlessError(row));
  });

export const adminClearErrorLogs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("error_logs")
      .delete()
      .gte("ts", "1900-01-01");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminResolveErrorLog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string; resolved: boolean }) => ({
    id: String(data.id),
    resolved: Boolean(data.resolved),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("error_logs")
      .update({
        resolved_at: data.resolved ? new Date().toISOString() : null,
        resolved_by: data.resolved ? context.userId : null,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
