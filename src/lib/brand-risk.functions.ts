import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { riskAcceptanceId } from "./brand-risk-summary";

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

export const adminBrandRiskAccepted = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const accepted: string[] = [];
    let after = "";
    while (true) {
      const { data, error } = await context.supabase.from("admin_settings")
        .select("key,value").like("key", "brand-risk-accepted:%").gt("key", after)
        .order("key").limit(500);
      if (error) throw new Error(error.message);
      if (!data?.length) break;
      for (const row of data) {
        const value = z.object({ id: z.string(), accepted: z.boolean() }).safeParse(row.value);
        if (value.success && value.data.accepted) accepted.push(value.data.id);
      }
      after = data[data.length - 1]!.key;
    }
    return accepted;
  });

export const adminBrandRiskAccept = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({
    site: z.enum(["byggliggaren", "restaurangboken", "entreprenadkoll"]),
    key: z.string().min(1).max(4000), accepted: z.boolean(),
  }).parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const id = riskAcceptanceId(data.site, data.key);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
    const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    const { error } = await context.supabase.from("admin_settings").upsert({
      key: `brand-risk-accepted:${hash}`, value: { id, accepted: data.accepted },
      updated_at: new Date().toISOString(), updated_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { id, accepted: data.accepted };
  });
