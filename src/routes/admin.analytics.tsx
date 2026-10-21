import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteFilter, useAdminSite, matchesSite } from "@/components/admin/SiteFilter";
import { useMemo, useState } from "react";
import { adminAnalytics } from "@/lib/admin.functions";
import { getSearchConsoleInsights } from "@/lib/gsc.functions";
import { SignupSources } from "@/components/admin/SignupSources";
import { industryFromPath, industryLabel, industryShort } from "@/lib/industry";
import { latestVisitorUser } from "@/lib/visitor-identity";

export const Route = createFileRoute("/admin/analytics")({
  head: () => ({ meta: [
    { title: "Besöksstatistik | Byggliggaren Admin" },
    { name: "description", content: "Besöksstatistik och identifierade användare för Byggliggaren, Pizzaregistret och Restaurangboken." },
    { property: "og:title", content: "Besöksstatistik | Byggliggaren Admin" },
    { property: "og:description", content: "Besöksstatistik för de tre sajterna." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminAnalytics,
});


type View = {
  path: string;
  session_id: string;
  visitor_id: string;
  referrer: string | null;
  user_agent: string | null;
  ts: string;
  user_id?: string | null;
  platform?: string | null;
  region?: string | null;
  city?: string | null;
  as_org?: string | null;
};

type Evt = {
  path: string;
  event_name: string;
  target: string | null;
  session_id: string;
  visitor_id: string;
  ts: string;
  meta: any;
  user_id?: string | null;
  platform?: string | null;
};

function detectDevice(ua: string | null): string {
  if (!ua) return "Okänd";
  if (/iPad|Tablet/i.test(ua)) return "Surfplatta";
  if (/Mobile|Android|iPhone/i.test(ua)) return "Mobil";
  return "Desktop";
}
function detectBrowser(ua: string | null): string {
  if (!ua) return "Okänd";
  if (/Edg\//.test(ua)) return "Edge";
  if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) return "Chrome";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return "Safari";
  return "Annat";
}
function detectOS(ua: string | null): string {
  if (!ua) return "Okänd";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macOS";
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad|iOS/i.test(ua)) return "iOS";
  if (/Linux/i.test(ua)) return "Linux";
  return "Annat";
}
function refSource(r: string | null): string {
  if (!r) return "Direkt";
  try {
    const h = new URL(r).hostname.replace(/^www\./, "");
    if (
      h.endsWith("lovable.dev") ||
      h.endsWith("lovable.app") ||
      h.includes("lovableproject.com")
    ) return "Lovable Directory";
    if (h.includes("google")) return "Google";
    if (h.includes("bing")) return "Bing";
    if (h.includes("facebook") || h.includes("fb.")) return "Facebook";
    if (h.includes("linkedin")) return "LinkedIn";
    if (h.includes("instagram")) return "Instagram";
    return h;
  } catch {
    return "Annat";
  }
}
function isMarketingPath(p: string) {
  // Endast publika/marketing-sidor — exkludera inloggade arbetsytor
  if (p.startsWith("/admin")) return false;
  if (p.startsWith("/projects/") || p === "/projects" || p === "/projekt") return false;
  if (p.startsWith("/checkin/")) return false;
  if (p.startsWith("/skv/")) return false;
  if (p.startsWith("/kvitton")) return false;
  if (p.startsWith("/api")) return false;
  return true;
}
function fmtDuration(sec: number) {
  if (!isFinite(sec) || sec <= 0) return "–";
  if (sec < 60) return `${Math.round(sec)}s`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}m ${s}s`;
}
function fmtRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "nyss";
  if (min < 60) return `${min} min sedan`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} tim sedan`;
  const d = Math.floor(h / 24);
  return `${d} d sedan`;
}

type VisitorRow = {
  visitor_id: string;
  seq: number;
  firstSeen: string;
  lastSeen: string;
  prevSeen: string | null;
  sessions: number;
  views: number;
  clicks: number;
  device: string;
  browser: string;
  os: string;
  source: string;
  topPage: string;
  totalSeconds: number;
  pages: string[];
  isReturning: boolean;
  engaged: boolean;
  user_id: string | null;
  initials: string | null;
  displayName: string | null;
  platform: "App" | "Webb";
  userKind: "admin" | "active" | "inactive" | null;
  hasProject: boolean;
  scannedQr: boolean;
  industry: string | null;
  industryAssumed: boolean;
  couponShown: boolean;
  couponClicked: boolean;
  region: string | null;
  city: string | null;
  company: string | null;
};

const NON_COMPANY_NETWORKS = [
  "telia", "telenor", "tele2", "com hem", "comhem", "bahnhof", "bredband2",
  "ownit", "hi3g", "tre ", "3 sverige", "boxer", "sappa", "ip-only", "ipo",
  "iptelecom", "fibra", "allt i ett", "stadsnat", "stadsnät", "open universe",
  "alltele", "obenetwork", "port80", "serverius", "google", "amazon", "microsoft",
  "azure", "cloudflare", "digitalocean", "hetzner", "ovh", "linode", "oracle",
  "akamai", "fastly", "facebook", "apple", "vodafone", "orange", "deutsche telekom",
  "t-mobile", "verizon", "at&t", "comcast", "charter", "starlink", "datacamp",
  "m247", "leaseweb", "contabo", "choopa", "vultr", "scaleway", "zscaler",
  "private customer", "residential", "broadband", "mobile", "mobil", "cellular", "isp",
];

function companyFromViews(views: View[]): string | null {
  const counts = new Map<string, number>();
  for (const view of views) {
    const org = view.as_org?.trim();
    if (!org || org.length < 3 || NON_COMPANY_NETWORKS.some((item) => org.toLowerCase().includes(item))) continue;
    counts.set(org, (counts.get(org) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}


function initialsFrom(name: string | null | undefined, email: string | null | undefined): string | null {
  const n = (name ?? "").trim();
  if (n) {
    const parts = n.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? "";
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
    const out = (first + last).toUpperCase();
    if (out) return out;
  }
  const e = (email ?? "").trim();
  if (e) {
    const local = e.split("@")[0] ?? "";
    const out = local.slice(0, 2).toUpperCase();
    if (out) return out;
  }
  return null;
}

function AdminAnalytics() {
  const [days, setDays] = useState(7);
  const [marketingOnly, setMarketingOnly] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [gscQuerySort, setGscQuerySort] = useState<"clicks" | "impressions">("clicks");
  const [gscPageSort, setGscPageSort] = useState<"clicks" | "impressions">("clicks");


  const fn = useServerFn(adminAnalytics);
  const gscFn = useServerFn(getSearchConsoleInsights);
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "analytics", days],
    queryFn: () => fn({ data: { days } }),
    refetchInterval: 60_000,
  });
  const { data: gsc } = useQuery({
    queryKey: ["admin", "gsc", days],
    queryFn: () => gscFn({ data: { days: Math.max(days, 7) } }),
    staleTime: 60 * 60_000,
  });


  const rawViews: View[] = data?.views ?? [];
  const rawEvents: Evt[] = data?.events ?? [];
  const profiles: Record<
    string,
    {
      email: string | null;
      full_name: string | null;
      is_admin?: boolean;
      has_active_project?: boolean;
      has_project?: boolean;
      industry?: string | null;
    }

  > = (data as any)?.profiles ?? {};

  const [site, setSite] = useAdminSite();
  const allViews = useMemo(
    () => rawViews.filter((v) => v.visitor_id !== "1" && matchesSite(site, (v as { site?: string }).site)),
    [rawViews, site],
  );
  const visitorSites = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const v of allViews) {
      const site = (v as { site?: string }).site;
      const k = site === "pizza" ? "Pizzaregistret" : site === "personalloggen" ? "Restaurangboken" : "Byggliggaren";
      if (!m.has(v.visitor_id)) m.set(v.visitor_id, new Set());
      m.get(v.visitor_id)?.add(k);
    }
    return m;
  }, [allViews]);
  const allEvents = useMemo(
    () => rawEvents.filter((e) => e.visitor_id !== "1" && matchesSite(site, (e as { site?: string }).site)),
    [rawEvents, site],
  );

  const views = useMemo(
    () => (marketingOnly ? allViews.filter((v) => isMarketingPath(v.path)) : allViews),
    [allViews, marketingOnly],
  );
  const events = useMemo(
    () => (marketingOnly ? allEvents.filter((e) => isMarketingPath(e.path)) : allEvents),
    [allEvents, marketingOnly],
  );

  const analysis = useMemo(() => {
    const byVisitor = new Map<string, View[]>();
    views.forEach((v) => {
      const arr = byVisitor.get(v.visitor_id) ?? [];
      arr.push(v);
      byVisitor.set(v.visitor_id, arr);
    });
    const eventsByVisitor = new Map<string, Evt[]>();
    events.forEach((e) => {
      const arr = eventsByVisitor.get(e.visitor_id) ?? [];
      arr.push(e);
      eventsByVisitor.set(e.visitor_id, arr);
    });

    const visitors: VisitorRow[] = [];
    byVisitor.forEach((arr, visitor_id) => {
      const ordered = [...arr].sort((a, b) => a.ts.localeCompare(b.ts));
      const firstSeen = ordered[0].ts;
      const lastSeen = ordered[ordered.length - 1].ts;
      // previous visit = timestamp of the session before the latest one
      let prevSeen: string | null = null;
      {
        const sessionTs = [...new Set(ordered.map((v) => v.session_id))].map((sid) => {
          const sRows = ordered.filter((v) => v.session_id === sid);
          return { sid, ts: sRows[sRows.length - 1].ts };
        });
        sessionTs.sort((a, b) => a.ts.localeCompare(b.ts));
        if (sessionTs.length >= 2) prevSeen = sessionTs[sessionTs.length - 2].ts;
      }
      const sessions = new Set(ordered.map((v) => v.session_id));
      // total time = sum per session (last - first); single-view sessions get 0
      let totalSeconds = 0;
      const bySess = new Map<string, View[]>();
      ordered.forEach((v) => {
        const a = bySess.get(v.session_id) ?? [];
        a.push(v);
        bySess.set(v.session_id, a);
      });
      bySess.forEach((s) => {
        if (s.length < 2) return;
        const sorted = [...s].sort((a, b) => a.ts.localeCompare(b.ts));
        const dur =
          (new Date(sorted[sorted.length - 1].ts).getTime() -
            new Date(sorted[0].ts).getTime()) /
          1000;
        totalSeconds += dur;
      });

      // top page
      const pageCount = new Map<string, number>();
      ordered.forEach((v) => pageCount.set(v.path, (pageCount.get(v.path) ?? 0) + 1));
      const topPage =
        [...pageCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ordered[0].path;

      const ua = ordered[ordered.length - 1].user_agent;
      const ref = ordered[0].referrer;
      const regionCounts = new Map<string, number>();
      const cityCounts = new Map<string, number>();
      ordered.forEach((v) => {
        if (v.region) regionCounts.set(v.region, (regionCounts.get(v.region) ?? 0) + 1);
        if (v.city) cityCounts.set(v.city, (cityCounts.get(v.city) ?? 0) + 1);
      });
      const region = regionCounts.size > 0
        ? [...regionCounts.entries()].sort((a, b) => b[1] - a[1])[0][0]
        : null;
      const city = cityCounts.size > 0
        ? [...cityCounts.entries()].sort((a, b) => b[1] - a[1])[0][0]
        : null;
      const clicks = (eventsByVisitor.get(visitor_id) ?? []).filter(
        (e) => e.event_name === "click",
      ).length;


      // latest known user_id for this visitor (login can happen mid-session)
      const user_id = latestVisitorUser([
        ...allViews.filter((row) => row.visitor_id === visitor_id),
        ...allEvents.filter((row) => row.visitor_id === visitor_id),
      ]);
      const profile = user_id ? profiles[user_id] ?? null : null;
      const displayName = profile?.full_name?.trim() || profile?.email || null;
      const initials = initialsFrom(profile?.full_name, profile?.email);
      const userKind: VisitorRow["userKind"] = !user_id
        ? null
        : profile?.is_admin
          ? "admin"
          : profile?.has_active_project
            ? "active"
            : "inactive";
      const isApp = ordered.some((v) => (v.platform ?? "").toLowerCase() === "app");

      // Bransch: från personens projekt (registrerade utan bransch = bygg),
      // annars gissad från vilka branschsidor besökaren tittat på.
      let industry: string | null = profile?.industry ?? null;
      let industryAssumed = false;
      if (!industry && user_id) {
        industry = "bygg";
        industryAssumed = true;
      }
      if (!industry) {
        for (const pth of [...pageCount.keys()]) {
          const guess = industryFromPath(pth);
          if (guess) {
            industry = guess;
            industryAssumed = true;
            break;
          }
        }
      }

      const engaged = ordered.length > 1 || totalSeconds > 20 || clicks > 0;
      const visitorEvents = eventsByVisitor.get(visitor_id) ?? [];
      const couponShown = visitorEvents.some((e) => e.event_name === "coupon_notice_shown");
      const couponClicked = visitorEvents.some((e) => e.event_name === "coupon_notice_cta");
      visitors.push({
        visitor_id,
        seq: 0,
        firstSeen,
        lastSeen,
        prevSeen,
        sessions: sessions.size,
        views: ordered.length,
        clicks,
        device: detectDevice(ua),
        browser: detectBrowser(ua),
        os: detectOS(ua),
        source: ordered[0].path === "/testa" || ordered[0].path.startsWith("/testa/") ? "Flygblad" : refSource(ref),
        topPage,
        totalSeconds,
        pages: [...pageCount.keys()],
        isReturning: sessions.size > 1,
        engaged,
        user_id,
        initials,
        displayName,
        platform: isApp ? "App" : "Webb",
        userKind,
        hasProject: !!profile?.has_project,
        scannedQr: visitorEvents.some((e) => e.event_name === "click" && /skanna|scan|qr/i.test(String((e as any).target ?? ""))),
        industry,
        industryAssumed,
        couponShown,
        couponClicked,
        region,
        city,
        company: companyFromViews(ordered),
      });

    });

    // Page engagement: views + avg-time per page (computed from session navigations)
    const pageStats = new Map<
      string,
      { views: number; uniques: Set<string>; totalDwell: number; dwellSamples: number; exits: number }
    >();
    const getP = (p: string) => {
      let s = pageStats.get(p);
      if (!s) {
        s = { views: 0, uniques: new Set(), totalDwell: 0, dwellSamples: 0, exits: 0 };
        pageStats.set(p, s);
      }
      return s;
    };
    const sessAll = new Map<string, View[]>();
    views.forEach((v) => {
      const a = sessAll.get(v.session_id) ?? [];
      a.push(v);
      sessAll.set(v.session_id, a);
    });
    sessAll.forEach((arr) => {
      const ordered = [...arr].sort((a, b) => a.ts.localeCompare(b.ts));
      for (let i = 0; i < ordered.length; i++) {
        const v = ordered[i];
        const s = getP(v.path);
        s.views += 1;
        s.uniques.add(v.visitor_id);
        if (i < ordered.length - 1) {
          const dwell =
            (new Date(ordered[i + 1].ts).getTime() - new Date(v.ts).getTime()) / 1000;
          if (dwell > 0 && dwell < 600) {
            s.totalDwell += dwell;
            s.dwellSamples += 1;
          }
        } else {
          s.exits += 1;
        }
      }
    });
    const topPages = [...pageStats.entries()]
      .map(([path, s]) => ({
        path,
        views: s.views,
        uniques: s.uniques.size,
        avgDwell: s.dwellSamples ? s.totalDwell / s.dwellSamples : 0,
        exitRate: s.views ? s.exits / s.views : 0,
      }))
      .sort((a, b) => b.uniques - a.uniques);

    // Entry & exit pages — per session first/last path, paired with source
    const entryMap = new Map<string, { sessions: number; visitors: Set<string>; sources: Map<string, number> }>();
    const exitMap = new Map<string, { sessions: number; visitors: Set<string> }>();
    sessAll.forEach((arr) => {
      const ordered = [...arr].sort((a, b) => a.ts.localeCompare(b.ts));
      const first = ordered[0];
      const last = ordered[ordered.length - 1];
      const eIn = entryMap.get(first.path) ?? { sessions: 0, visitors: new Set(), sources: new Map() };
      eIn.sessions += 1;
      eIn.visitors.add(first.visitor_id);
      const src = refSource(first.referrer);
      eIn.sources.set(src, (eIn.sources.get(src) ?? 0) + 1);
      entryMap.set(first.path, eIn);
      const eOut = exitMap.get(last.path) ?? { sessions: 0, visitors: new Set() };
      eOut.sessions += 1;
      eOut.visitors.add(last.visitor_id);
      exitMap.set(last.path, eOut);
    });
    const totalSessions = sessAll.size;
    const entryPages = [...entryMap.entries()]
      .map(([path, s]) => {
        const topSrc = [...s.sources.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Direkt";
        return {
          path,
          sessions: s.sessions,
          visitors: s.visitors.size,
          topSource: topSrc,
          share: totalSessions ? s.sessions / totalSessions : 0,
        };
      })
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 12);
    const exitPages = [...exitMap.entries()]
      .map(([path, s]) => {
        const ps = pageStats.get(path);
        const exitRate = ps && ps.views ? ps.exits / ps.views : 0;
        return {
          path,
          sessions: s.sessions,
          visitors: s.visitors.size,
          exitRate,
          share: totalSessions ? s.sessions / totalSessions : 0,
        };
      })
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 12);

    // Sources
    const srcMap = new Map<string, { visitors: Set<string>; engaged: Set<string> }>();
    visitors.forEach((vr) => {
      let s = srcMap.get(vr.source);
      if (!s) {
        s = { visitors: new Set(), engaged: new Set() };
        srcMap.set(vr.source, s);
      }
      s.visitors.add(vr.visitor_id);
      if (vr.engaged) s.engaged.add(vr.visitor_id);
    });
    const sources = [...srcMap.entries()]
      .map(([k, s]) => ({
        source: k,
        visitors: s.visitors.size,
        engagedRate: s.visitors.size ? s.engaged.size / s.visitors.size : 0,
      }))
      .sort((a, b) => b.visitors - a.visitors);

    // Branscher
    const indMap = new Map<string, number>();
    visitors.forEach((vr) => {
      const k = vr.industry ?? "okand";
      indMap.set(k, (indMap.get(k) ?? 0) + 1);
    });
    const industries: [string, number][] = [...indMap.entries()]
      .map(([k, v]) => [k === "okand" ? "Okänd bransch" : industryLabel(k), v] as [string, number])
      .sort((a, b) => b[1] - a[1]);

    // Devices
    const devMap = new Map<string, number>();
    visitors.forEach((vr) => devMap.set(vr.device, (devMap.get(vr.device) ?? 0) + 1));
    const devices = [...devMap.entries()].sort((a, b) => b[1] - a[1]);

    // Regioner / län
    const regionMap = new Map<string, { visitors: Set<string> }>();
    visitors.forEach((vr) => {
      if (!vr.region) return;
      let s = regionMap.get(vr.region);
      if (!s) {
        s = { visitors: new Set() };
        regionMap.set(vr.region, s);
      }
      s.visitors.add(vr.visitor_id);
    });
    const regions: [string, number][] = [...regionMap.entries()]
      .map(([k, s]) => [k, s.visitors.size] as [string, number])
      .sort((a, b) => b[1] - a[1]);


    // Clicks (engagement)
    const clickMap = new Map<string, { count: number; visitors: Set<string> }>();
    events
      .filter((e) => e.event_name === "click")
      .forEach((c) => {
        const k = c.target ?? "?";
        let s = clickMap.get(k);
        if (!s) {
          s = { count: 0, visitors: new Set() };
          clickMap.set(k, s);
        }
        s.count += 1;
        s.visitors.add(c.visitor_id);
      });
    const clicks = [...clickMap.entries()]
      .map(([target, s]) => ({ target, count: s.count, visitors: s.visitors.size }))
      .sort((a, b) => b.visitors - a.visitors)
      .slice(0, 15);

    // Tilldela löp-id baserat på första besöket (äldsta = #1)
    [...visitors]
      .sort((a, b) => a.firstSeen.localeCompare(b.firstSeen))
      .forEach((v, i) => {
        v.seq = i + 1;
      });

    visitors.sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));

    const totalVisitors = visitors.length;
    const returning = visitors.filter((v) => v.isReturning).length;
    const engaged = visitors.filter((v) => v.engaged).length;
    const couponShown = visitors.filter((v) => v.couponShown).length;
    const couponClicked = visitors.filter((v) => v.couponClicked).length;
    const avgSessionSec =
      visitors.reduce((acc, v) => acc + v.totalSeconds, 0) /
      Math.max(1, visitors.reduce((a, v) => a + v.sessions, 0));

    return {
      visitors,
      totalVisitors,
      returning,
      engaged,
      couponShown,
      couponClicked,
      avgSessionSec,
      pageViews: views.length,
      topPages: topPages.slice(0, 12),
      entryPages,
      exitPages,
      sources: sources.slice(0, 10),
      industries,
      devices,
      regions,
      clicks,
    };

  }, [views, events, profiles, allViews, allEvents]);

  const selectedVisitor = useMemo(
    () => analysis.visitors.find((v) => v.visitor_id === selected) ?? null,
    [analysis.visitors, selected],
  );

  const visitorTimeline = useMemo(() => {
    if (!selected) return [];
    const v = allViews.filter((x) => x.visitor_id === selected);
    const e = allEvents.filter((x) => x.visitor_id === selected);
    const items: { ts: string; kind: "view" | "click" | "result"; label: string; path: string }[] = [];
    v.forEach((x) => items.push({ ts: x.ts, kind: "view", label: x.path, path: x.path }));
    e.filter((x) => x.event_name === "click").forEach((x) =>
      items.push({ ts: x.ts, kind: "click", label: x.target ?? "klick", path: x.path }),
    );
    e.filter((x) => x.event_name === "liggare_test_result").forEach((x) =>
      items.push({ ts: x.ts, kind: "result", label: `Testresultat: ${x.target ?? "okänt"}`, path: x.path }),
    );
    return items.sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 60);
  }, [selected, allViews, allEvents]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Besökare</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Vilka som hittar hit, vad de tittar på och var de fastnar.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <SiteFilter value={site} onChange={setSite} />
          <label className="flex items-center gap-2 text-xs text-muted-foreground border border-border rounded-md px-2.5 py-1.5 bg-card cursor-pointer">
            <input
              type="checkbox"
              checked={marketingOnly}
              onChange={(e) => setMarketingOnly(e.target.checked)}
              className="accent-primary"
            />
            Endast publika sidor
          </label>
          <div className="flex items-center gap-1 text-sm border border-border rounded-md bg-card p-1">
            {[1, 7, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-2.5 py-1 rounded ${days === d ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {d === 1 ? "24h" : `${d} dgr`}
              </button>
            ))}
          </div>
          <a
            href="https://personalliggare.io/stats?password=Byggliggaren"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium border border-border rounded-md px-2.5 py-1.5 bg-card hover:bg-surface transition-colors"
            title="Öppnar personalliggare.io/stats med lösenord förifyllt"
          >
            personalliggare.io/stats ↗
          </a>
        </div>
      </div>


      {isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar…</p>
      ) : (
        <>

          {site === "all" && (data?.unlinkedRegistrations.length ?? 0) > 0 && (
            <Section title="Registrerade utan kopplad besökshistorik" subtitle="Kontot är registrerat. Inloggning och tidigare besök är ännu inte kopplade till kontot.">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr className="border-b border-border">
                      <th className="text-left px-4 py-2 font-medium">Besökare</th>
                      <th className="text-left px-4 py-2 font-medium">Registrerad</th>
                      <th className="text-left px-4 py-2 font-medium">Vertikal</th>
                      <th className="text-left px-4 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.unlinkedRegistrations.map((registration) => (
                      <tr key={registration.id} className="border-b border-border/50">
                        <td className="px-4 py-2">{registration.email || registration.full_name || "Registrerad"}</td>
                        <td className="px-4 py-2 whitespace-nowrap">{new Date(registration.created_at).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</td>
                        <td className="px-4 py-2 text-muted-foreground">Okänd</td>
                        <td className="px-4 py-2">Registrerad</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          <Section
            title="Besökare"
            subtitle={`${analysis.visitors.length} unika personer · klicka för att se hela resan`}
          >
            <div className="px-4 pb-2 flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-muted ring-2 ring-offset-1 ring-offset-background ring-orange-500" />
                Har registrerat projekt
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm bg-brand-accent/20 border border-border" />
                Är/har varit inloggad (befintlig)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm bg-card border border-border" />
                Möjlig ny kund
              </span>
            </div>
            <div className="overflow-x-auto">

              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-2 font-medium">#</th>
                    <th className="text-left px-2 py-2 font-medium">Besökare</th>
                    <th className="text-left px-2 py-2 font-medium">Vertikal</th>
                    <th className="text-left px-2 py-2 font-medium">Senast</th>
                    <th className="text-left px-2 py-2 font-medium">Föregående</th>
                    <th className="text-left px-2 py-2 font-medium">Källa</th>
                    <th className="text-left px-2 py-2 font-medium">Plats</th>
                    <th className="text-left px-2 py-2 font-medium">Företag</th>
                    <th className="text-left px-2 py-2 font-medium">Bransch</th>
                    <th className="text-left px-2 py-2 font-medium">Plattform</th>
                    <th className="text-left px-2 py-2 font-medium">Enhet</th>
                    <th className="text-left px-2 py-2 font-medium">Mest sedda sida</th>
                    <th className="text-right px-2 py-2 font-medium">Sidor</th>
                    <th className="text-right px-2 py-2 font-medium">Sess.</th>
                    <th className="text-right px-2 py-2 font-medium">Klick</th>
                    <th className="text-right px-4 py-2 font-medium">Tid</th>

                  </tr>
                </thead>
                <tbody>
                  {analysis.visitors.map((v) => (
                    <tr
                      key={v.visitor_id}
                      onClick={() => setSelected(v.visitor_id)}
                      className={`border-b border-border/50 cursor-pointer ${
                        v.user_id || v.hasProject || v.scannedQr || v.platform === "App" || v.pages.some((p) => p.startsWith("/projects") || p.startsWith("/projekt/"))
                          ? selected === v.visitor_id ? "bg-brand-accent/20" : "bg-brand-accent/10 hover:bg-brand-accent/15"
                          : selected === v.visitor_id ? "bg-surface" : "hover:bg-surface"
                      }`}
                    >
                      <td className="px-4 py-2 tabular-nums text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-2">
                          <span>#{v.seq}</span>
                          {v.initials ? (
                            <>
                              <span
                                title={`${v.displayName ?? ""}${
                                  v.userKind === "admin"
                                    ? " · superadmin"
                                    : v.userKind === "active"
                                      ? " · aktivt projekt"
                                      : " · registrerad utan aktivt projekt"
                                }${v.hasProject ? " · har registrerat projekt" : ""}`}
                                className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-semibold text-white ${
                                  v.userKind === "admin"
                                    ? "bg-blue-600"
                                    : v.userKind === "active"
                                      ? "bg-green-600"
                                      : "bg-red-600"
                                } ${v.hasProject ? "ring-2 ring-offset-1 ring-offset-background ring-orange-500" : ""}`}
                              >
                                {v.initials}
                              </span>

                              {v.displayName && (
                                <span className="text-foreground text-xs truncate max-w-[180px]" title={v.displayName}>
                                  {v.displayName}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-muted-foreground/60 text-[10px] italic">anonym</span>
                          )}
                        </span>
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs">
                        {v.user_id ? (
                          <span className="text-foreground" title={v.displayName ?? undefined}>
                            {profiles[v.user_id]?.email || v.displayName || "Inloggad"}
                          </span>
                        ) : <span className="text-muted-foreground">Anonym</span>}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs">
                        {[...(visitorSites.get(v.visitor_id) ?? new Set(["Byggliggaren"]))].map((n) => (
                          <span key={n} className={`mr-1 inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${n === "Byggliggaren" ? "bg-primary/10 text-primary" : n === "Restaurangboken" ? "bg-foreground text-background" : "bg-success/15 text-success"}`}>{n}</span>
                        ))}
                      </td>

                      <td className="px-4 py-2 whitespace-nowrap text-muted-foreground text-xs">
                        <span className="tabular-nums">
                          {new Date(v.lastSeen).toLocaleString("sv-SE", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        <span className="text-muted-foreground/60 ml-1">({fmtRelative(v.lastSeen)})</span>
                        {v.couponShown && (
                          <span
                            className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 text-[10px] font-medium"
                            title="Fick upp kupongnotisen (TESTA20)"
                          >
                            kupong
                          </span>
                        )}
                        {v.couponClicked && (
                          <span
                            className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-green-600/15 text-green-700 text-[10px] font-medium"
                            title="Klickade på kupongnotisens CTA"
                          >
                            kupong-CTA
                          </span>
                        )}
                        {v.isReturning && (
                          <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-medium">
                            återk.
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap text-muted-foreground text-xs">
                        {v.prevSeen ? (
                          <span className="tabular-nums">
                            {new Date(v.prevSeen).toLocaleString("sv-SE", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40 italic">–</span>
                        )}
                      </td>
                      <td className="px-2 py-2">{v.source}</td>
                      <td className="px-2 py-2 text-xs">
                        {v.city || v.region ? (
                          <span>
                            {v.city && <span className="font-medium">{v.city}</span>}
                            {v.city && v.region && <span className="text-muted-foreground/60">, </span>}
                            {v.region && (
                              <span className={v.city ? "text-muted-foreground" : "font-medium"}>{v.region}</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40 italic">–</span>
                        )}
                      </td>

                      <td className="px-2 py-2 text-xs">
                        {v.company ? (
                          <a
                            href={`https://www.google.com/search?q=${encodeURIComponent(`${v.company} kontakt e-post`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-primary hover:underline"
                            onClick={(event) => event.stopPropagation()}
                            title="Sök efter företagets kontaktuppgifter"
                          >
                            {v.company}
                          </a>
                        ) : (
                          <span className="text-muted-foreground/40 italic">–</span>
                        )}
                      </td>

                      <td className="px-2 py-2 whitespace-nowrap">
                        {v.industry ? (
                          <span
                            className="inline-block px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-medium"
                            title={industryLabel(v.industry) + (v.industryAssumed ? " · antagen" : " · från registrerat projekt")}
                          >
                            {industryShort(v.industry)}
                            {v.industryAssumed && "*"}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40 text-[10px] italic">–</span>
                        )}
                      </td>
                      <td className="px-2 py-2">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            v.platform === "App"
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {v.platform}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-xs text-muted-foreground">
                        {v.device} · {v.browser}
                      </td>
                      <td className="px-2 py-2 font-mono text-xs truncate max-w-[14rem]">{v.topPage}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{v.views}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{v.sessions}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{v.clicks}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                        {fmtDuration(v.totalSeconds)}
                      </td>
                    </tr>
                  ))}
                  {analysis.visitors.length === 0 && (
                    <tr>
                        <td className="px-4 py-3 text-muted-foreground" colSpan={16}>
                          Inga besökare i perioden
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>

          <SignupSources />


          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <Stat label="Unika besökare" value={analysis.totalVisitors} />
            <Stat
              label="Nya"
              value={analysis.totalVisitors - analysis.returning}
              hint={`${pct(analysis.totalVisitors - analysis.returning, analysis.totalVisitors)}`}
            />
            <Stat
              label="Återkommande"
              value={analysis.returning}
              hint={pct(analysis.returning, analysis.totalVisitors)}
            />
            <Stat
              label="Engagerade"
              value={analysis.engaged}
              hint={pct(analysis.engaged, analysis.totalVisitors)}
            />
            <Stat label="Snitt-tid / session" value={fmtDuration(analysis.avgSessionSec)} />
            <Stat
              label="Såg kupongnotis"
              value={analysis.couponShown}
              hint={pct(analysis.couponShown, analysis.totalVisitors)}
            />
            <Stat
              label="Klickade kupong-CTA"
              value={analysis.couponClicked}
              hint={pct(analysis.couponClicked, analysis.couponShown)}
            />
          </div>

          <div className="grid lg:grid-cols-3 gap-4">
            <Section title="Var de fastnar" subtitle="Sidor sorterat efter unika besökare">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-2 font-medium">Sida</th>
                    <th className="text-right px-2 py-2 font-medium">Besökare</th>
                    <th className="text-right px-2 py-2 font-medium">Snitt-tid</th>
                    <th className="text-right px-4 py-2 font-medium">Lämnar</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.topPages.map((p) => (
                    <tr key={p.path} className="border-b border-border/50">
                      <td className="px-4 py-2 truncate max-w-[14rem] font-mono text-xs">
                        <a href={p.path} target="_blank" rel="noreferrer" className="text-primary hover:underline" title={`Öppna ${p.path}`}>
                          {p.path}
                        </a>
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{p.uniques}</td>
                      <td className="px-2 py-2 text-right tabular-nums text-muted-foreground">
                        {fmtDuration(p.avgDwell)}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                        {Math.round(p.exitRate * 100)}%
                      </td>
                    </tr>
                  ))}
                  {analysis.topPages.length === 0 && (
                    <tr>
                      <td className="px-4 py-3 text-muted-foreground" colSpan={4}>
                        Ingen data
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Section>

            <Section title="Hur de hittar hit" subtitle="Källa & andel engagerade">
              <ul className="divide-y divide-border">
                {analysis.sources.map((s) => (
                  <li key={s.source} className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
                    <span className="truncate">{s.source}</span>
                    <span className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="tabular-nums">{s.visitors} bes.</span>
                      <span className="tabular-nums">{Math.round(s.engagedRate * 100)}% eng.</span>
                    </span>
                  </li>
                ))}
                {analysis.sources.length === 0 && (
                  <li className="px-4 py-3 text-sm text-muted-foreground">Ingen data</li>
                )}
              </ul>
            </Section>

            <Section title="Branscher" subtitle="Per besökare — registrerade utan angiven bransch räknas som bygg">
              <BarList rows={analysis.industries} />
            </Section>

            <Section title="Enheter">
              <BarList rows={analysis.devices} />
            </Section>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <Section
              title="Län / regioner"
              subtitle="Unika besökare per län i Sverige (visas när nya besök kommer in)"
            >
              <BarList rows={analysis.regions} />
            </Section>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <Section

              title="Var de kommer in"
              subtitle="Första sidan i besöket (landningssida) + vanligaste källa"
            >
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-2 font-medium">Sida</th>
                    <th className="text-left px-2 py-2 font-medium">Främsta källa</th>
                    <th className="text-right px-2 py-2 font-medium">Sess.</th>
                    <th className="text-right px-4 py-2 font-medium">Andel</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.entryPages.map((p) => (
                    <tr key={p.path} className="border-b border-border/50">
                      <td className="px-4 py-2 truncate max-w-[14rem] font-mono text-xs">
                        <a href={p.path} target="_blank" rel="noreferrer" className="text-primary hover:underline" title={`Öppna ${p.path}`}>
                          {p.path}
                        </a>
                      </td>
                      <td className="px-2 py-2 text-xs text-muted-foreground truncate max-w-[10rem]">{p.topSource}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{p.sessions}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                        {Math.round(p.share * 100)}%
                      </td>
                    </tr>
                  ))}
                  {analysis.entryPages.length === 0 && (
                    <tr><td className="px-4 py-3 text-muted-foreground" colSpan={4}>Ingen data</td></tr>
                  )}
                </tbody>
              </table>
            </Section>

            <Section
              title="Var de lämnar"
              subtitle="Sista sidan i besöket — höga andelar = möjliga friktionspunkter"
            >
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-2 font-medium">Sida</th>
                    <th className="text-right px-2 py-2 font-medium">Sess.</th>
                    <th className="text-right px-2 py-2 font-medium">Andel</th>
                    <th className="text-right px-4 py-2 font-medium">Exit-rate</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.exitPages.map((p) => (
                    <tr key={p.path} className="border-b border-border/50">
                      <td className="px-4 py-2 truncate max-w-[14rem] font-mono text-xs">
                        <a href={p.path} target="_blank" rel="noreferrer" className="text-primary hover:underline" title={`Öppna ${p.path}`}>
                          {p.path}
                        </a>
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{p.sessions}</td>
                      <td className="px-2 py-2 text-right tabular-nums text-muted-foreground">
                        {Math.round(p.share * 100)}%
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                        {Math.round(p.exitRate * 100)}%
                      </td>
                    </tr>
                  ))}
                  {analysis.exitPages.length === 0 && (
                    <tr><td className="px-4 py-3 text-muted-foreground" colSpan={4}>Ingen data</td></tr>
                  )}
                </tbody>
              </table>
            </Section>
          </div>

          {selectedVisitor && (
            <Section
              title={`Besökare #${selectedVisitor.seq}`}
              subtitle={`${selectedVisitor.device} · ${selectedVisitor.os} · ${selectedVisitor.browser} · kom från ${selectedVisitor.source}`}
            >
              <ul className="divide-y divide-border">
                {visitorTimeline.map((t, i) => (
                  <li key={i} className="px-4 py-2 flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${t.kind === "click" ? "bg-primary/10 text-primary" : t.kind === "result" ? "bg-brand-accent/15 text-brand-accent" : "bg-surface text-muted-foreground"}`}
                      >
                        {t.kind === "click" ? "KLICK" : t.kind === "result" ? "RESULTAT" : "SIDA"}
                      </span>
                      <span className="truncate font-mono text-xs">{t.label}</span>
                    </span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {fmtRelative(t.ts)}
                    </span>
                  </li>
                ))}
                {visitorTimeline.length === 0 && (
                  <li className="px-4 py-3 text-sm text-muted-foreground">Ingen aktivitet</li>
                )}
              </ul>
            </Section>
          )}

          <Section title="Vad de klickar på" subtitle="Knappar och länkar sorterat efter unika besökare">
            <ul className="divide-y divide-border">
              {analysis.clicks.length === 0 && (
                <li className="px-4 py-3 text-sm text-muted-foreground">Ingen data</li>
              )}
              {analysis.clicks.map((c) => (
                <li key={c.target} className="px-4 py-2.5 text-sm flex items-center justify-between gap-3">
                  <span className="truncate">{c.target}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {c.visitors} bes. · {c.count} klick
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            title="SEO – sökord från Google"
            subtitle={
              gsc?.available
                ? `Senaste ${Math.max(days, 7)} dagarna från Google Search Console`
                : `Google Search Console: ${gsc?.reason ?? "data ej tillgänglig"}`
            }
          >
            <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border">
              <div>
                <div className="px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground bg-surface">
                  Top sökord
                </div>
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr className="border-b border-border">
                      <th className="text-left px-4 py-2 font-medium">Sökord</th>
                      <th
                        className={`text-right px-2 py-2 font-medium cursor-pointer select-none hover:text-foreground ${gscQuerySort === "clicks" ? "text-foreground" : ""}`}
                        onClick={() => setGscQuerySort("clicks")}
                        title="Sortera efter klick"
                      >
                        Klick {gscQuerySort === "clicks" ? "↓" : ""}
                      </th>
                      <th
                        className={`text-right px-2 py-2 font-medium cursor-pointer select-none hover:text-foreground ${gscQuerySort === "impressions" ? "text-foreground" : ""}`}
                        onClick={() => setGscQuerySort("impressions")}
                        title="Sortera efter visningar"
                      >
                        Visn. {gscQuerySort === "impressions" ? "↓" : ""}
                      </th>
                      <th className="text-right px-2 py-2 font-medium">CTR</th>
                      <th className="text-right px-4 py-2 font-medium">Pos.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...(gsc?.queries ?? [])]
                      .sort((a, b) => b[gscQuerySort] - a[gscQuerySort])
                      .map((q) => (
                      <tr key={q.keys[0]} className="border-b border-border/50">
                        <td className="px-4 py-2 truncate max-w-[16rem]">{q.keys[0]}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{q.clicks}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{q.impressions}</td>
                        <td className="px-2 py-2 text-right tabular-nums text-muted-foreground">
                          {Math.round(q.ctr * 100)}%
                        </td>
                        <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                          {q.position.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                    {(!gsc?.queries || gsc.queries.length === 0) && (
                      <tr>
                        <td colSpan={5} className="px-4 py-3 text-muted-foreground text-sm">
                          {gsc?.available ? "Inga sökord i perioden." : "Koppla Google Search Console för att se data."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

              </div>
              <div>
                <div className="px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground bg-surface">
                  Top sidor (Google)
                </div>
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr className="border-b border-border">
                      <th className="text-left px-4 py-2 font-medium">Sida</th>
                      <th
                        className={`text-right px-2 py-2 font-medium cursor-pointer select-none hover:text-foreground ${gscPageSort === "clicks" ? "text-foreground" : ""}`}
                        onClick={() => setGscPageSort("clicks")}
                        title="Sortera efter klick"
                      >
                        Klick {gscPageSort === "clicks" ? "↓" : ""}
                      </th>
                      <th
                        className={`text-right px-2 py-2 font-medium cursor-pointer select-none hover:text-foreground ${gscPageSort === "impressions" ? "text-foreground" : ""}`}
                        onClick={() => setGscPageSort("impressions")}
                        title="Sortera efter visningar"
                      >
                        Visn. {gscPageSort === "impressions" ? "↓" : ""}
                      </th>
                      <th className="text-right px-4 py-2 font-medium">Pos.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...(gsc?.pages ?? [])]
                      .sort((a, b) => b[gscPageSort] - a[gscPageSort])
                      .map((p) => {
                      const path = (() => {
                        try { return new URL(p.keys[0]).pathname; } catch { return p.keys[0]; }
                      })();
                      return (
                        <tr key={p.keys[0]} className="border-b border-border/50">
                          <td className="px-4 py-2 font-mono text-xs truncate max-w-[16rem]">{path}</td>
                          <td className="px-2 py-2 text-right tabular-nums">{p.clicks}</td>
                          <td className="px-2 py-2 text-right tabular-nums">{p.impressions}</td>
                          <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                            {p.position.toFixed(1)}
                          </td>
                        </tr>
                      );
                    })}

                    {(!gsc?.pages || gsc.pages.length === 0) && (
                      <tr>
                        <td colSpan={4} className="px-4 py-3 text-muted-foreground text-sm">
                          {gsc?.available ? "Inga sidor i perioden." : "Inväntar Search Console-data."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </Section>
        </>

      )}
    </div>
  );
}

function pct(n: number, total: number) {
  if (!total) return "0%";
  return `${Math.round((n / total) * 100)}%`;
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="border border-border rounded-md bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold mt-0.5">{value}</div>
      {hint && <div className="text-[11px] text-muted-foreground mt-0.5">{hint}</div>}
    </div>
  );
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-border rounded-md bg-card overflow-hidden">
      <div className="px-4 py-2.5 border-b border-border">
        <div className="text-sm font-medium">{title}</div>
        {subtitle && <div className="text-xs text-muted-foreground mt-0.5">{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}

function BarList({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, v]) => v));
  if (rows.length === 0) return <p className="px-4 py-3 text-sm text-muted-foreground">Ingen data</p>;
  return (
    <ul className="divide-y divide-border">
      {rows.map(([k, v]) => (
        <li key={k} className="px-4 py-2">
          <div className="flex items-center justify-between text-sm gap-3">
            <span className="truncate">{k}</span>
            <span className="text-muted-foreground tabular-nums text-xs">{v}</span>
          </div>
          <div className="mt-1 h-1.5 bg-surface rounded overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${(v / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
