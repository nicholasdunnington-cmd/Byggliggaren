import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GATEWAY = "https://connector-gateway.lovable.dev/google_search_console";
const SITE_URL = "https://byggliggaren.com/";

type GscRow = {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

async function fetchGsc(dimensions: "query" | "page", days: number, limit = 25) {
  const apiKey = process.env.GOOGLE_SEARCH_CONSOLE_API_KEY;
  const lovableKey = process.env.LOVABLE_API_KEY;
  if (!apiKey || !lovableKey) {
    return { available: false as const, reason: "missing-keys", rows: [] as GscRow[] };
  }
  const end = new Date();
  const start = new Date(Date.now() - days * 86400_000);
  const body = {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    dimensions: [dimensions],
    rowLimit: limit,
  };
  try {
    const res = await fetch(
      `${GATEWAY}/webmasters/v3/sites/${encodeURIComponent(SITE_URL)}/searchAnalytics/query`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lovableKey}`,
          "X-Connection-Api-Key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) {
      return { available: false as const, reason: `gsc-${res.status}`, rows: [] as GscRow[] };
    }
    const json = await res.json();
    return { available: true as const, reason: null, rows: (json.rows ?? []) as GscRow[] };
  } catch (e: any) {
    return { available: false as const, reason: e?.message ?? "error", rows: [] as GscRow[] };
  }
}

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) throw new Error("Forbidden");
}

export const getSearchConsoleInsights = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { days: number }) => ({
    days: Math.min(Math.max(data?.days ?? 28, 7), 90),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const [queries, pages] = await Promise.all([
      fetchGsc("query", data.days, 25),
      fetchGsc("page", data.days, 25),
    ]);
    return {
      available: queries.available,
      reason: queries.reason ?? pages.reason,
      queries: [...queries.rows].sort((a, b) => b.clicks - a.clicks),
      pages: [...pages.rows].sort((a, b) => b.clicks - a.clicks),
    };
  });
