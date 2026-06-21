import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}

export const getMarketingDashboards = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { data } = await (supabaseAdmin as any)
      .from("admin_settings")
      .select("value")
      .eq("key", "marketing_dashboards")
      .maybeSingle();
    const v = (data?.value ?? {}) as { ga4_url?: string; ads_url?: string };
    return { ga4_url: v.ga4_url ?? "", ads_url: v.ads_url ?? "" };
  });

export const saveMarketingDashboards = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { ga4_url: string; ads_url: string }) => ({
    ga4_url: (d.ga4_url ?? "").trim(),
    ads_url: (d.ads_url ?? "").trim(),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await (supabaseAdmin as any)
      .from("admin_settings")
      .upsert({
        key: "marketing_dashboards",
        value: { ga4_url: data.ga4_url, ads_url: data.ads_url },
        updated_at: new Date().toISOString(),
        updated_by: context.userId,
      });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
