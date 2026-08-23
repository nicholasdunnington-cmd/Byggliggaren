import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { industryFromPath } from "@/lib/industry";

const EXCLUDED_EMAILS = new Set(["nicholas.dunnington@gmail.com"]);

export type SignupSource = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
  source: string;
  medium: string | null;
  campaign: string | null;
  keyword: string | null;
  keyword_note: string | null;
  referrer: string | null;
  landing_path: string | null;
  first_seen: string | null;
  industry: string;
  industry_source: "project" | "landing" | "default";
};

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

function classify(referrer: string | null, utm: Record<string, string | null>, gclid: string | null) {
  if (gclid || utm.utm_source?.toLowerCase() === "google" && utm.utm_medium?.match(/cpc|ppc|paid/i)) {
    return "Google Ads";
  }
  if (utm.utm_source) {
    const s = utm.utm_source.toLowerCase();
    if (s.includes("google")) return "Google (kampanj)";
    if (s.includes("facebook") || s.includes("instagram")) return "Meta";
    if (s.includes("linkedin")) return "LinkedIn";
    if (s === "email" || utm.utm_medium?.toLowerCase() === "email") return "E-post";
    return utm.utm_source;
  }
  const h = hostOf(referrer);
  if (!h) return "Direkt / okänd";
  if (h.includes("google")) return "Google (organiskt)";
  if (h.includes("bing")) return "Bing";
  if (h.includes("duckduckgo")) return "DuckDuckGo";
  if (h.includes("yahoo")) return "Yahoo";
  if (h.includes("facebook") || h === "fb.com" || h.includes("instagram")) return "Meta";
  if (h.includes("linkedin")) return "LinkedIn";
  if (h.endsWith("lovable.dev") || h.endsWith("lovable.app") || h.includes("lovableproject.com"))
    return "Lovable Directory";
  if (h.includes("byggliggaren") || h.includes("personalliggare.io")) return "Intern";
  return h;
}

function keywordFrom(referrer: string | null, utm: Record<string, string | null>) {
  if (utm.utm_term) return { keyword: utm.utm_term, note: null as string | null };
  if (referrer) {
    try {
      const u = new URL(referrer);
      const q = u.searchParams.get("q") || u.searchParams.get("query") || u.searchParams.get("p");
      if (q) return { keyword: q, note: null as string | null };
    } catch {
      /* ignore */
    }
  }
  return { keyword: null, note: null as string | null };
}

export const adminSignupSources = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: role } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!role) throw new Error("Forbidden");

    const { data: profiles, error } = await supabaseAdmin
      .from("profiles")
      .select("id,email,full_name,created_at")
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);

    const users = (profiles ?? []).filter(
      (p) => !(p.email && EXCLUDED_EMAILS.has(p.email.toLowerCase())),
    );
    const ids = users.map((u) => u.id as string);
    if (ids.length === 0) return { users: [] as SignupSource[] };

    // Bransch per registrerad person — från deras projekt. Projekt utan bransch
    // (äldre data) räknas som bygg.
    const industryByUser = new Map<string, string>();
    for (const part of chunk(ids, 100)) {
      const { data } = await supabaseAdmin
        .from("projects")
        .select("owner_id,industry,created_at")
        .in("owner_id", part)
        .order("created_at", { ascending: true });
      for (const r of data ?? []) {
        const owner = (r as any).owner_id as string | null;
        if (!owner || industryByUser.has(owner)) continue;
        industryByUser.set(owner, ((r as any).industry as string) || "bygg");
      }
    }

    // 1) Hitta alla enheter (visitor_id) som kopplats till varje användare
    const visitorToUser = new Map<string, string>();
    for (const part of chunk(ids, 100)) {
      const { data } = await supabaseAdmin
        .from("page_views")
        .select("user_id,visitor_id")
        .in("user_id", part)
        .limit(20000);
      for (const r of data ?? []) {
        if (r.visitor_id && r.user_id && !visitorToUser.has(r.visitor_id)) {
          visitorToUser.set(r.visitor_id, r.user_id as string);
        }
      }
    }

    const visitorIds = [...visitorToUser.keys()];

    // 2) Första sidvisningen per enhet = hur de hittade hit
    type First = { referrer: string | null; path: string | null; ts: string };
    const firstByUser = new Map<string, First>();
    for (const part of chunk(visitorIds, 100)) {
      const { data } = await supabaseAdmin
        .from("page_views")
        .select("visitor_id,referrer,path,ts")
        .in("visitor_id", part)
        .order("ts", { ascending: true })
        .limit(20000);
      for (const r of data ?? []) {
        const uid = visitorToUser.get(r.visitor_id);
        if (!uid) continue;
        const prev = firstByUser.get(uid);
        if (!prev || r.ts < prev.ts) {
          firstByUser.set(uid, { referrer: r.referrer, path: r.path, ts: r.ts });
        }
      }
    }

    // 3) Landningshändelser med UTM/gclid (om de finns)
    const utmByUser = new Map<string, Record<string, any>>();
    for (const part of chunk(visitorIds, 100)) {
      const { data } = await supabaseAdmin
        .from("page_events")
        .select("visitor_id,meta,ts")
        .eq("event_name", "landing")
        .in("visitor_id", part)
        .order("ts", { ascending: true })
        .limit(20000);
      for (const r of data ?? []) {
        const uid = visitorToUser.get(r.visitor_id);
        if (!uid) continue;
        const meta = (r.meta ?? {}) as Record<string, any>;
        const existing = utmByUser.get(uid);
        const hasSignal = meta.utm_source || meta.gclid || meta.utm_term;
        if (!existing || (hasSignal && !(existing.utm_source || existing.gclid))) {
          utmByUser.set(uid, meta);
        }
      }
    }

    const result: SignupSource[] = users.map((u) => {
      const first = firstByUser.get(u.id as string);
      const meta = utmByUser.get(u.id as string) ?? {};
      const utm = {
        utm_source: (meta.utm_source as string) ?? null,
        utm_medium: (meta.utm_medium as string) ?? null,
        utm_campaign: (meta.utm_campaign as string) ?? null,
        utm_term: (meta.utm_term as string) ?? null,
      };
      const gclid = (meta.gclid as string) ?? null;
      const referrer = first?.referrer ?? (meta.referrer as string) ?? null;
      const source = classify(referrer, utm, gclid);
      const kw = keywordFrom(referrer, utm);
      let note = kw.note;
      if (!kw.keyword) {
        if (source === "Google Ads") note = "Sökord finns i Google Ads (gclid loggad)";
        else if (source.startsWith("Google")) note = "Google lämnar inte ut sökord – se Search Console";
      }
      const landingPath = first?.path ?? (meta.landing_path as string) ?? null;
      const projectIndustry = industryByUser.get(u.id as string) ?? null;
      const landingIndustry = projectIndustry ? null : industryFromPath(landingPath);
      const industry = projectIndustry ?? landingIndustry ?? "bygg";
      const industry_source: SignupSource["industry_source"] = projectIndustry
        ? "project"
        : landingIndustry
          ? "landing"
          : "default";
      return {
        user_id: u.id as string,
        email: (u.email as string) ?? null,
        full_name: (u.full_name as string) ?? null,
        created_at: u.created_at as string,
        source,
        medium: utm.utm_medium,
        campaign: utm.utm_campaign,
        keyword: kw.keyword,
        keyword_note: note,
        referrer,
        landing_path: landingPath,
        first_seen: first?.ts ?? null,
        industry,
        industry_source,
      };
    });

    return { users: result };
  });
