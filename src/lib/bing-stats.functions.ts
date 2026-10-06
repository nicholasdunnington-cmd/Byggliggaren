import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SITE = "https://www.byggliggaren.com/";
const API = "https://ssl.bing.com/webmaster/api.svc/json";

async function assertAdmin(supabase: any, userId: string) {
  const { data: role } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!role) throw new Error("Forbidden");
}

async function bingGet(path: string) {
  const apiKey = process.env["BING_WEBMASTER_API_KEY"];
  if (!apiKey) throw new Error("Bing API-nyckel saknas");
  const res = await fetch(`${API}/${path}?siteUrl=${encodeURIComponent(SITE)}&apikey=${apiKey}`);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Bing API svarade ${res.status}: ${body.slice(0, 200)}`);
  }
  const json = (await res.json()) as { d?: unknown };
  return json.d;
}

type TrafficRow = { Date: string; Clicks: number; Impressions: number };
type QueryRow = { Query: string; Clicks: number; Impressions: number; AvgClickPosition: number; AvgImpressionPosition: number };
type PageRow = { Url: string; Clicks: number; Impressions: number; AvgClickPosition: number; AvgImpressionPosition: number };
type UrlCounts = { IndexedPages: number; BlockedUrls: number; CrawledPages: number; DiscoveredPages: number; InIndex: number };

export const adminBingStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const [traffic, queries, pages, counts] = await Promise.all([
      bingGet("GetRankAndTrafficStats") as Promise<TrafficRow[]>,
      bingGet("GetQueryStats") as Promise<QueryRow[]>,
      bingGet("GetPageStats") as Promise<PageRow[]>,
      bingGet("GetUrlCounts") as Promise<UrlCounts>,
    ]);

    const series = (traffic ?? []).map((r) => ({
      date: (r.Date ?? "").slice(0, 10),
      clicks: r.Clicks ?? 0,
      impressions: r.Impressions ?? 0,
    }));
    const clicks = series.reduce((s, r) => s + r.clicks, 0);
    const impressions = series.reduce((s, r) => s + r.impressions, 0);

    return {
      generatedAt: new Date().toISOString(),
      summary: {
        clicks,
        impressions,
        ctr: impressions > 0 ? clicks / impressions : 0,
        indexedPages: counts?.IndexedPages ?? counts?.InIndex ?? 0,
        crawledPages: counts?.CrawledPages ?? 0,
        blockedUrls: counts?.BlockedUrls ?? 0,
      },
      series,
      queries: (queries ?? []).slice(0, 25).map((q) => ({
        query: q.Query,
        clicks: q.Clicks,
        impressions: q.Impressions,
        position: q.AvgImpressionPosition,
      })),
      pages: (pages ?? []).slice(0, 25).map((p) => ({
        url: p.Url,
        clicks: p.Clicks,
        impressions: p.Impressions,
        position: p.AvgImpressionPosition,
      })),
    };
  });
