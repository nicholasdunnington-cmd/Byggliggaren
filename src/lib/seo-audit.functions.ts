import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ORIGIN = "https://byggliggaren.com";
const GATEWAY = "https://connector-gateway.lovable.dev/google_search_console";
const MAX_PAGES = 60;

export type PageAudit = {
  url: string;
  status: number;
  title: string | null;
  titleLength: number;
  description: string | null;
  descriptionLength: number;
  words: number;
  h1: number;
  jsonLd: boolean;
  canonical: string | null;
  ogImage: boolean;
  noindex: boolean;
  issues: string[];
};

export type SeoAudit = Awaited<ReturnType<typeof runAudit>>;

function textOf(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function attr(html: string, re: RegExp) {
  const m = html.match(re);
  return m ? m[1].trim() : null;
}

async function auditPage(url: string): Promise<PageAudit> {
  const base: PageAudit = {
    url,
    status: 0,
    title: null,
    titleLength: 0,
    description: null,
    descriptionLength: 0,
    words: 0,
    h1: 0,
    jsonLd: false,
    canonical: null,
    ogImage: false,
    noindex: false,
    issues: [],
  };
  try {
    const res = await fetch(url, { headers: { "User-Agent": "ByggliggarenSeoAudit/1.0" } });
    base.status = res.status;
    if (!res.ok) {
      base.issues.push(`Sidan svarar med HTTP ${res.status}`);
      return base;
    }
    const html = await res.text();
    base.title = attr(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
    base.titleLength = base.title?.length ?? 0;
    base.description =
      attr(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ??
      attr(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    base.descriptionLength = base.description?.length ?? 0;
    base.words = textOf(html).split(" ").filter(Boolean).length;
    base.h1 = (html.match(/<h1[\s>]/gi) ?? []).length;
    base.jsonLd = /application\/ld\+json/i.test(html);
    base.canonical = attr(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i);
    base.ogImage = /property=["']og:image["']/i.test(html);
    base.noindex = /name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html);

    if (!base.title) base.issues.push("Saknar titel");
    else if (base.titleLength > 60) base.issues.push(`Titel ${base.titleLength} tecken (max 60)`);
    if (!base.description) base.issues.push("Saknar metabeskrivning");
    else if (base.descriptionLength > 160)
      base.issues.push(`Metabeskrivning ${base.descriptionLength} tecken (max 160)`);
    if (base.words < 400) base.issues.push(`Tunt innehåll – ${base.words} ord (mål 400+)`);
    if (base.h1 === 0) base.issues.push("Saknar H1");
    if (base.h1 > 1) base.issues.push(`${base.h1} H1-rubriker`);
    if (!base.jsonLd) base.issues.push("Saknar strukturerad data (JSON-LD)");
    if (!base.canonical) base.issues.push("Saknar canonical");
    if (base.noindex) base.issues.push("Sidan är noindex");
  } catch (e: any) {
    base.issues.push(`Kunde inte hämtas: ${e?.message ?? "fel"}`);
  }
  return base;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length) as R[];
  let index = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (index < items.length) {
        const i = index++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-Web", "PerplexityBot", "Google-Extended"];

async function aiReadiness() {
  const checks: { label: string; ok: boolean; detail: string }[] = [];

  const fetchText = async (path: string) => {
    try {
      const res = await fetch(`${ORIGIN}${path}`, { headers: { "User-Agent": "ByggliggarenSeoAudit/1.0" } });
      return { ok: res.ok, status: res.status, body: res.ok ? await res.text() : "" };
    } catch {
      return { ok: false, status: 0, body: "" };
    }
  };

  const robots = await fetchText("/robots.txt");
  checks.push({
    label: "robots.txt",
    ok: robots.ok,
    detail: robots.ok ? `${robots.body.split("\n").length} rader` : `HTTP ${robots.status}`,
  });
  if (robots.ok) {
    const blocked = AI_BOTS.filter((bot) => {
      const re = new RegExp(`User-agent:\\s*${bot}[\\s\\S]*?Disallow:\\s*/\\s*(\\n|$)`, "i");
      return re.test(robots.body);
    });
    checks.push({
      label: "AI-robotar tillåtna",
      ok: blocked.length === 0,
      detail: blocked.length ? `Blockerade: ${blocked.join(", ")}` : "Inga AI-robotar blockeras",
    });
    checks.push({
      label: "Sitemap anges i robots.txt",
      ok: /sitemap:/i.test(robots.body),
      detail: /sitemap:/i.test(robots.body) ? "Ja" : "Saknas",
    });
  }

  const llms = await fetchText("/llms.txt");
  checks.push({
    label: "llms.txt",
    ok: llms.ok && llms.body.length > 200,
    detail: llms.ok ? `${llms.body.length} tecken` : `HTTP ${llms.status}`,
  });

  const facts = await fetchText("/api/public/facts.json");
  checks.push({
    label: "facts.json (maskinläsbara fakta)",
    ok: facts.ok,
    detail: facts.ok ? "Tillgänglig" : `HTTP ${facts.status}`,
  });

  const sitemap = await fetchText("/sitemap.xml");
  const urls = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  checks.push({
    label: "sitemap.xml",
    ok: sitemap.ok && urls.length > 0,
    detail: sitemap.ok ? `${urls.length} adresser` : `HTTP ${sitemap.status}`,
  });

  return { checks, urls };
}

type GscRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };

async function gsc(dimension: "query" | "page", days: number, limit = 25) {
  const apiKey = process.env.GOOGLE_SEARCH_CONSOLE_API_KEY;
  const lovableKey = process.env.LOVABLE_API_KEY;
  if (!apiKey || !lovableKey) return { available: false as const, reason: "missing-keys", rows: [] as GscRow[] };
  const body = {
    startDate: new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    dimensions: [dimension],
    rowLimit: limit,
  };
  try {
    const res = await fetch(
      `${GATEWAY}/webmasters/v3/sites/${encodeURIComponent(`${ORIGIN}/`)}/searchAnalytics/query`,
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
    if (!res.ok) return { available: false as const, reason: `gsc-${res.status}`, rows: [] as GscRow[] };
    const json = await res.json();
    return { available: true as const, reason: null, rows: (json.rows ?? []) as GscRow[] };
  } catch (e: any) {
    return { available: false as const, reason: e?.message ?? "error", rows: [] as GscRow[] };
  }
}

async function runAudit(days: number) {
  const ai = await aiReadiness();
  const urls = ai.urls.filter((u) => u.startsWith(ORIGIN)).slice(0, MAX_PAGES);
  const [pages, queries, gscPages] = await Promise.all([
    mapLimit(urls, 6, auditPage),
    gsc("query", days, 25),
    gsc("page", days, 25),
  ]);

  const withIssues = pages.filter((p) => p.issues.length > 0);
  const summary = {
    pages: pages.length,
    withIssues: withIssues.length,
    longTitles: pages.filter((p) => p.titleLength > 60).length,
    longDescriptions: pages.filter((p) => p.descriptionLength > 160).length,
    missingDescription: pages.filter((p) => !p.description).length,
    thin: pages.filter((p) => p.words > 0 && p.words < 400).length,
    noJsonLd: pages.filter((p) => p.status === 200 && !p.jsonLd).length,
    broken: pages.filter((p) => p.status !== 200).length,
  };

  const search = {
    available: queries.available,
    reason: queries.reason ?? gscPages.reason,
    clicks: queries.rows.reduce((s, r) => s + r.clicks, 0),
    impressions: queries.rows.reduce((s, r) => s + r.impressions, 0),
    queries: [...queries.rows].sort((a, b) => b.clicks - a.clicks),
    pages: [...gscPages.rows].sort((a, b) => b.clicks - a.clicks),
    // stora visningar men låg klickfrekvens = titel/beskrivning bör skärpas
    lowCtr: [...queries.rows]
      .filter((r) => r.impressions >= 50 && r.ctr < 0.02)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 10),
    nearlyTop: [...queries.rows]
      .filter((r) => r.position > 3 && r.position <= 20)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 10),
  };

  return {
    generatedAt: new Date().toISOString(),
    days,
    summary,
    pages: [...pages].sort((a, b) => b.issues.length - a.issues.length),
    ai: ai.checks,
    search,
  };
}

const INDEXNOW_KEY = "60ad7c0dc6764558b86ef943f7879b12";

async function assertAdmin(supabase: any, userId: string) {
  const { data: role } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!role) throw new Error("Forbidden");
}

export const adminPingIndexNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { urls?: string[] }) => ({
    urls: [...new Set((data?.urls ?? []).filter((u) => typeof u === "string" && u.startsWith(ORIGIN)))].slice(0, 100),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.urls.length === 0) return { submitted: 0, status: 0 };
    const res = await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: "byggliggaren.com",
        key: INDEXNOW_KEY,
        keyLocation: `${ORIGIN}/${INDEXNOW_KEY}.txt`,
        urlList: data.urls,
      }),
    });
    return { submitted: data.urls.length, status: res.status };
  });

export const adminSeoAudit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { days?: number }) => ({ days: Math.min(Math.max(data?.days ?? 28, 7), 90) }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: role } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!role) throw new Error("Forbidden");
    return runAudit(data.days);
  });
