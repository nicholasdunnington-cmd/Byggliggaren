import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const TOKEN_RE = /^[A-Za-z0-9_-]{8,128}$/;
const UUID_RE = /^[a-f0-9-]{36}$/;

// Krav för att visa recensionsförfrågan: minst 15 inloggningar/incheckningar
// ELLER att första aktiviteten är minst 25 dagar gammal.
const MIN_EVENTS = 15;
const MIN_DAYS = 25;

async function evaluate(count: number, firstTs: string | null | undefined, which: "review" | "review_worker" = "review", site?: string | null, platform?: string | null) {
  const { loadNoticeSettings, resolveNoticeSite } = await import("@/lib/notice-settings.server");
  const { noticeForSite } = await import("@/lib/notice-settings");
  // Varje sajt kan ha egna gränser och egen period.
  const cfg = noticeForSite(await loadNoticeSettings(), which, resolveNoticeSite(site));
  const days = firstTs
    ? Math.floor((Date.now() - new Date(firstTs).getTime()) / 86_400_000)
    : 0;
  let allowed = cfg.enabled;
  if (which === "review_worker") {
    // Arbetare är inte inloggade: sajt och period avgörs här, svaren sparas i enheten.
    const { decideNotice, EMPTY_HISTORY } = await import("@/lib/notice-rules");
    const { noticeDevice } = await import("@/lib/notice-settings");
    allowed = decideNotice({ afterCta: "done" }, cfg, resolveNoticeSite(site), EMPTY_HISTORY, new Date(), noticeDevice(platform)).show;
  }
  return {
    eligible: allowed && (count >= (cfg.min_events ?? MIN_EVENTS) || days >= (cfg.min_days ?? MIN_DAYS)),
    count,
    days,
    laterDays: cfg.later_days,
    optoutDays: cfg.optout_days,
  };
}

export const getOwnerReviewEligibility = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ count }, { data: firstLogin }, { data: firstProject }] = await Promise.all([
      supabase
        .from("project_logins")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
      supabase
        .from("project_logins")
        .select("ts")
        .eq("user_id", userId)
        .order("ts", { ascending: true })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("projects")
        .select("created_at")
        .eq("owner_id", userId)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);
    const firstTs = firstLogin?.ts ?? firstProject?.created_at ?? null;
    return evaluate(count ?? 0, firstTs);
  });

export const getWorkerReviewEligibility = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string; employeeId: string; site?: string; platform?: string }) => {
    if (!TOKEN_RE.test(data.token)) throw new Error("Ogiltig token");
    if (!UUID_RE.test(data.employeeId)) throw new Error("Ogiltigt id");
    return { token: data.token, employeeId: data.employeeId, site: typeof data.site === "string" ? data.site : null, platform: typeof data.platform === "string" ? data.platform : null };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ count }, { data: first }] = await Promise.all([
      supabaseAdmin
        .from("check_ins")
        .select("id", { count: "exact", head: true })
        .eq("employee_id", data.employeeId)
        .eq("type", "in"),
      supabaseAdmin
        .from("check_ins")
        .select("ts")
        .eq("employee_id", data.employeeId)
        .order("ts", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);
    return evaluate(count ?? 0, first?.ts ?? null, "review_worker", data.site, data.platform);
  });
