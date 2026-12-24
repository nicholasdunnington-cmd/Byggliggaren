import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SITES = ["byggliggaren", "pizzaregistret", "restaurangboken", "entreprenadkoll"] as const;
type Site = (typeof SITES)[number];
const siteOf = (v: unknown): Site => (SITES as readonly string[]).includes(String(v)) ? (v as Site) : "byggliggaren";

async function assertAdmin(supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> }, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
}

export const adminBrandRiskList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { site?: string }) => ({ site: siteOf(data?.site) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { listSitePaths, RISK_ORIGINS } = await import("./brand-risk.server");
    const res = await listSitePaths(data.site);
    return { origin: RISK_ORIGINS[data.site], paths: res.paths, error: res.error ?? null };
  });

export const adminBrandRiskScan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { site?: string; paths?: string[] }) => ({
    site: siteOf(data?.site),
    paths: [...new Set((data?.paths ?? []).filter((p) => typeof p === "string" && /^\/(?!\/)[^\s]{0,300}$/.test(p)))].slice(0, 12),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { scanPaths } = await import("./brand-risk.server");
    const { loadPrivacyIndex } = await import("./brand-risk-privacy.server");
    let privacy;
    let privacyError: string | null = null;
    try { privacy = await loadPrivacyIndex(); } catch (e) { privacyError = e instanceof Error ? e.message : "Kunde inte läsa registrerade uppgifter"; }
    return { pages: await scanPaths(data.site, data.paths, privacy), privacyError };
  });
