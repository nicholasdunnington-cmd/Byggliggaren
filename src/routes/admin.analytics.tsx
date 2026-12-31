import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteFilter, useAdminSite, matchesSite } from "@/components/admin/SiteFilter";
import { useMemo, useState } from "react";
import { adminAnalytics, adminSetVisitorReview } from "@/lib/admin.functions";
import { filterReviewAnalytics, isVisitorReview } from "@/lib/admin-review";
import { getSearchConsoleInsights } from "@/lib/gsc.functions";
import { toast } from "sonner";
import { SignupSources } from "@/components/admin/SignupSources";
import { industryFromPath, industryLabel, industryShort } from "@/lib/industry";
import { latestVisitorUser } from "@/lib/visitor-identity";
import { startedFilmSites, latestOverviewVisitors } from "@/lib/visitor-overview";
import { visitorTime } from "@/lib/visitor-time";
import { isEntreprenadkollPath } from "@/lib/entreprenadkoll-host";
import { maxScrollByPath, scrollByPath, READ_TO_END_PCT } from "@/lib/visitor-scroll";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Film } from "lucide-react";

export const Route = createFileRoute("/admin/analytics")({
  head: () => ({ meta: [
    { title: "Besöksstatistik | Superadmin" },
    { name: "description", content: "Besöksstatistik för Byggliggaren, Restaurangboken och Entreprenadkoll." },
    { property: "og:title", content: "Besöksstatistik | Superadmin" },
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
  site?: string;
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
  estimatedTime: boolean;
  pages: string[];
  pageScroll: Record<string, number>;
  isReturning: boolean;
  engaged: boolean;
  user_id: string | null;
  initials: string | null;
  displayName: string | null;
  platform: "App" | "Webb";
  userKind: "admin" | "active" | "inactive" | null;
  hasProject: boolean;
  scannedQr: boolean;
  filmSites: string[];
  industry: string | null;
  industryAssumed: boolean;
  couponShown: boolean;
  couponClicked: boolean;
  region: string | null;
  city: string | null;
  company: string | null;
  isReview: boolean;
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
  const [showReview, setShowReview] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [gscQuerySort, setGscQuerySort] = useState<"clicks" | "impressions">("clicks");
  const [gscPageSort, setGscPageSort] = useState<"clicks" | "impressions">("clicks");


  const fn = useServerFn(adminAnalytics);
  const setVisitorReviewFn = useServerFn(adminSetVisitorReview);
  const gscFn = useServerFn(getSearchConsoleInsights);
  const qc = useQueryClient();
  const { data, isLoading, error: analyticsError } = useQuery({
    queryKey: ["admin", "analytics", days],
    queryFn: () => fn({ data: { days } }),
    refetchInterval: 60_000,
  });
  const reviewMutation = useMutation({
    mutationFn: (vars: { visitorId?: string | null; userId?: string | null; isReview: boolean }) =>
      setVisitorReviewFn({ data: vars }),
    onSuccess: (_d, vars) => {
      toast.success(vars.isReview ? "Markerat som review-konto" : "Avmarkerat som review-konto");
      qc.invalidateQueries({ queryKey: ["admin", "analytics"] });
      qc.invalidateQueries({ queryKey: ["admin", "all-projects"] });
      qc.invalidateQueries({ queryKey: ["admin", "projects"] });
      qc.invalidateQueries({ queryKey: ["admin", "overview-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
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
      is_review?: boolean;
      has_active_project?: boolean;
      has_project?: boolean;
      industry?: string | null;
    }

  > = (data as any)?.profiles ?? {};
  const reviewUserIds = useMemo(
    () => new Set(Object.entries(profiles).filter(([, p]) => Boolean(p.is_review)).map(([id]) => id)),
    [profiles],
  );
  const reviewVisitorIds = useMemo(
    () => new Set<string>(((data as { reviewVisitorIds?: string[] } | undefined)?.reviewVisitorIds) ?? []),
    [data],
  );
  const reviewFiltered = useMemo(
    () => filterReviewAnalytics(rawViews, rawEvents, reviewUserIds, reviewVisitorIds, showReview),
    [rawViews, rawEvents, reviewUserIds, reviewVisitorIds, showReview],
  );
  const visibleUnlinkedRegistrations = useMemo(
    () =>
      ((data?.unlinkedRegistrations ?? []) as { id: string; email: string | null; full_name: string | null; created_at: string; is_review?: boolean }[]).filter(
        (r) => showReview || !r.is_review,
      ),
    [data?.unlinkedRegistrations, showReview],
  );

  const [site, setSite] = useAdminSite();
  const allViews = useMemo(
    () => reviewFiltered.views.filter((v) => v.visitor_id !== "1" && matchesSite(site, (v as { site?: string }).site)),
    [reviewFiltered.views, site],
  );
  const visitorSites = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const v of allViews) {
      const site = (v as { site?: string }).site;
      const k = site === "entreprenadkoll" || isEntreprenadkollPath(v.path.split(/[?#]/)[0] ?? v.path) ? "Entreprenadkoll" : site === "personalloggen" ? "Restaurangboken" : "Byggliggaren";
      if (!m.has(v.visitor_id)) m.set(v.visitor_id, new Set());
      m.get(v.visitor_id)?.add(k);
    }
    return m;
  }, [allViews]);
  const allEvents = useMemo(
    () => reviewFiltered.events.filter((e) => e.visitor_id !== "1" && matchesSite(site, (e as { site?: string }).site)),
    [reviewFiltered.events, site],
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
      const activity = eventsByVisitor.get(visitor_id) ?? [];
      const lastSeen = [...ordered, ...activity].reduce((latest, row) => row.ts > latest ? row.ts : latest, ordered[ordered.length - 1].ts);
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
      const time = visitorTime(ordered, activity);
      const totalSeconds = time.totalSeconds;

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
        estimatedTime: time.estimatedSeconds > 0 || !time.hasMeasured,
        pages: [...new Set(ordered.map((v) => v.path))],
        pageScroll: Object.fromEntries(maxScrollByPath(activity)),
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
        filmSites: startedFilmSites(visitorEvents),
        couponShown,
        couponClicked,
        region,
        city,
        company: companyFromViews(ordered),
        isReview: isVisitorReview(visitor_id, user_id, reviewUserIds, reviewVisitorIds),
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
    // Replace navigation estimates wherever visible-time checkpoints exist.
    for (const [path, stats] of pageStats) {
      const pageEvents = events.filter(e => e.path === path && e.event_name === "page_time");
      if (pageEvents.length === 0) continue;
      const measured = visitorTime([], pageEvents);
      const pageIds = new Set(pageEvents.map(e => e.meta?.page_id).filter(Boolean));
      stats.totalDwell = measured.totalSeconds;
      stats.dwellSamples = pageIds.size;
    }
    const scrollStats = scrollByPath(events);
    const topPages = [...pageStats.entries()]
      .map(([path, s]) => ({
        scroll: scrollStats.get(path) ?? null,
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

  const overviewVisitors = useMemo(() => latestOverviewVisitors(analysis.visitors), [analysis.visitors]);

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
          <div className="flex items-center gap-1 text-xs border border-border rounded-md bg-card p-1" role="group" aria-label="Filtrera review-konton">
            <button
              type="button"
              aria-pressed={!showReview}
              onClick={() => setShowReview(false)}
              className={`px-2 py-1 rounded ${!showReview ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Visa inte review-konto
            </button>
            <button
              type="button"
              aria-pressed={showReview}
              onClick={() => setShowReview(true)}
              className={`px-2 py-1 rounded ${showReview ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Visa alla
            </button>
          </div>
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


      {analyticsError ? (
        <p role="alert" className="text-sm text-destructive">Besöksstatistiken kunde inte hämtas fullständigt. Försök igen.</p>
      ) : isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar…</p>
      ) : (
        <>

          {site === "all" && visibleUnlinkedRegistrations.length > 0 && (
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
                    {visibleUnlinkedRegistrations.map((registration) => (
                      <tr key={registration.id} className="border-b border-border/50">
                        <td className="px-4 py-2">
                          <div>{registration.email || registration.full_name || "Registrerad"}</div>
                          <label className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(registration.is_review)}
                              disabled={reviewMutation.isPending}
                              onChange={(e) => reviewMutation.mutate({ userId: registration.id, isReview: e.target.checked })}
                            />
                            Review-konto
                          </label>
                        </td>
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
            subtitle={`${analysis.visitors.length} unika personer${analysis.visitors.length > 100 ? " · senaste 100 visas" : ""}`}
          >
            <div className="px-4 pb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-blue-600" />
                Superadmin
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-green-600" />
                Aktivt projekt
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-red-600" />
                Registrerad utan aktivt projekt
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm bg-card border border-border" />
                Anonym
              </span>
            </div>
            <div>
              <table className="w-full table-fixed text-sm" aria-label="Besökslista">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="w-[58%] px-3 py-2 text-left font-medium sm:w-[34%]">Besökare</th>
                    <th className="w-[14%] px-2 py-2 text-left font-medium sm:w-[20%]">Sajt</th>
                    <th className="px-2 py-2 text-left font-medium sm:w-[18%]">Senast</th>
                    <th className="hidden px-2 py-2 text-left font-medium lg:table-cell lg:w-[14%]">Källa</th>
                    <th className="hidden px-3 py-2 text-right font-medium sm:table-cell sm:w-[14%]">Aktivitet</th>
                  </tr>
                </thead>
                <tbody>
                  {overviewVisitors.map((v) => (
                    <tr key={v.visitor_id} className={`border-b border-border/50 align-top ${selected === v.visitor_id ? "bg-surface" : "hover:bg-surface"}`}>
                      <td colSpan={selected === v.visitor_id ? 5 : undefined} className="p-0">
                        {selected === v.visitor_id ? (
                          <>
                            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border/50 px-3 py-2">
                              <div className="min-w-0">
                                <div className="break-all text-xs font-medium">{v.user_id ? profiles[v.user_id]?.email || v.displayName || "Inloggad" : `Anonym #${v.seq}`}</div>
                                <div className="flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
                                  <span>Besökare #{v.seq}</span>
                                  <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={v.isReview}
                                      disabled={reviewMutation.isPending}
                                      onChange={(e) => reviewMutation.mutate({ visitorId: v.visitor_id, userId: v.user_id, isReview: e.target.checked })}
                                    />
                                    Review-konto
                                  </label>
                                </div>
                              </div>
                              <Button variant="ghost" size="icon" className="shrink-0" onClick={() => setSelected(null)} aria-label={`Stäng besökare #${v.seq}`}><ChevronUp /></Button>
                            </div>
                            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-3 py-3 text-xs sm:grid-cols-3 lg:grid-cols-4">
                              {[
                                ["Sajt", [...(visitorSites.get(v.visitor_id) ?? new Set(["Byggliggaren"]))].join(", ")],
                                ["Senaste besök", new Date(v.lastSeen).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" })],
                                ["Föregående besök", v.prevSeen ? new Date(v.prevSeen).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" }) : "–"],
                                ["Källa", v.source],
                                ["Plats", [v.city, v.region].filter(Boolean).join(", ") || "–"],
                                ["Bransch", v.industry ? industryLabel(v.industry) + (v.industryAssumed ? " (antagen)" : "") : "–"],
                                ["Plattform", v.platform],
                                ["Enhet", `${v.device} · ${v.os} · ${v.browser}`],
                                ["Mest sedda sida", v.topPage],
                                ["Sidvisningar", String(v.views)],
                                ["Sessioner", String(v.sessions)],
                                ["Klick", String(v.clicks)],
                                [v.estimatedTime ? "Tid (äldre data uppskattad)" : "Tid (synlig sida)", `${v.estimatedTime ? "≈ " : ""}${fmtDuration(v.totalSeconds)}`],
                                ["Återkommande", v.isReturning ? "Ja" : "Nej"],
                                ["Film", v.filmSites.length ? `Startat film: ${v.filmSites.join(", ")}` : "Ingen registrerad filmstart"],
                                ["Kupong", v.couponClicked ? "Klickat" : v.couponShown ? "Visad" : "–"],
                              ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted-foreground">{label}</dt><dd className="mt-0.5 break-words">{value}</dd></div>)}
                              <div className="min-w-0"><dt className="text-muted-foreground">Företag</dt><dd className="mt-0.5 break-words">{v.company ? <a className="text-primary hover:underline" href={`https://www.google.com/search?q=${encodeURIComponent(`${v.company} kontakt e-post`)}`} target="_blank" rel="noreferrer">{v.company}</a> : "–"}</dd></div>
                            </dl>
                            <div className="border-t border-border/50 px-3 py-3">
                              <p className="text-xs text-muted-foreground">Besökta sidor i ordning</p>
                              <ol className="mt-1.5 space-y-0.5 text-xs">
                                {v.pages.map((p, i) => (
                                  <li key={p} className="flex items-baseline gap-2 break-all">
                                    <span className="w-4 shrink-0 text-right tabular-nums text-muted-foreground">{i + 1}.</span>
                                    <span className="min-w-0 flex-1">{p}</span>
                                    <span className="shrink-0 tabular-nums text-muted-foreground" title="Hur långt ner på sidan besökaren som mest scrollade">{v.pageScroll[p] !== undefined ? `Scroll ${v.pageScroll[p]} %` : "Scroll –"}</span>
                                  </li>
                                ))}
                              </ol>
                            </div>
                          </>
                        ) : (
                          <div>
                            <Button variant="ghost" className="h-auto w-full justify-start gap-2 rounded-none px-3 py-2 text-left" onClick={() => setSelected(v.visitor_id)} aria-label={`Visa besökare #${v.seq}`}>
                              {v.initials && <span title={v.userKind === "admin" ? "Superadmin" : v.userKind === "active" ? "Aktivt projekt" : "Registrerad utan aktivt projekt"} className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-primary-foreground ${v.userKind === "admin" ? "bg-blue-600" : v.userKind === "active" ? "bg-green-600" : "bg-red-600"}`}>{v.initials}</span>}
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-medium" title={v.user_id ? profiles[v.user_id]?.email || v.displayName || undefined : undefined}>{v.user_id ? profiles[v.user_id]?.email || v.displayName || "Inloggad" : `Anonym #${v.seq}`}</span>
                                {v.user_id && <span className="block text-[10px] text-muted-foreground">#{v.seq}{v.displayName && profiles[v.user_id]?.email && v.displayName !== profiles[v.user_id]?.email ? ` · ${v.displayName}` : ""}</span>}
                                <span className="mt-0.5 block text-[10px] font-normal tabular-nums text-muted-foreground sm:hidden">{v.clicks} klick · Tid {v.estimatedTime ? "≈ " : ""}{fmtDuration(v.totalSeconds)}</span>
                                {v.filmSites.length > 0 && <span title={`Startat film: ${v.filmSites.join(", ")}`} className="mt-0.5 flex items-center gap-1 text-[10px] font-normal text-primary"><Film className="h-3 w-3 shrink-0" aria-hidden="true" />Startat film</span>}
                                {v.isReturning && <span className="block text-[10px] font-normal text-muted-foreground sm:hidden">Återkommande</span>}
                              </span>
                              <ChevronDown className="shrink-0 text-muted-foreground" />
                            </Button>
                            <label className="inline-flex items-center gap-1.5 px-3 pb-2 text-[11px] text-muted-foreground cursor-pointer">
                              <input
                                type="checkbox"
                                checked={v.isReview}
                                disabled={reviewMutation.isPending}
                                onChange={(e) => reviewMutation.mutate({ visitorId: v.visitor_id, userId: v.user_id, isReview: e.target.checked })}
                              />
                              Review-konto
                            </label>
                          </div>
                        )}
                      </td>
                      {selected !== v.visitor_id && <>
                        <td className="px-2 py-2.5 text-xs">
                          {[...(visitorSites.get(v.visitor_id) ?? new Set(["Byggliggaren"]))].map((n) => <span key={n} title={n} aria-label={n} style={n === "Entreprenadkoll" ? { backgroundColor: "var(--primary)", color: "var(--primary-foreground)" } : undefined} className={`mb-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-xs font-semibold ${n === "Entreprenadkoll" ? "ha-theme" : n === "Byggliggaren" ? "bg-admin-construction/10 text-admin-construction" : n === "Restaurangboken" ? "bg-foreground text-background" : "bg-success/15 text-success"}`}>{n === "Entreprenadkoll" ? "EK" : n.charAt(0)}</span>)}
                        </td>
                        <td className="px-2 py-2.5 text-xs text-muted-foreground" title={new Date(v.lastSeen).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" })}>
                          <span className="block tabular-nums">{new Date(v.lastSeen).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm", day: "2-digit", month: "2-digit" })}</span>
                          <span className="block tabular-nums">{new Date(v.lastSeen).toLocaleTimeString("sv-SE", { timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit" })}</span>
                        </td>
                        <td className="hidden break-words px-2 py-2.5 text-xs lg:table-cell">{v.source}</td>
                        <td className="hidden px-3 py-2.5 text-right text-xs sm:table-cell">
                          <span className="block tabular-nums">{v.views} sidor · {v.clicks} klick</span>
                          <span className="block text-muted-foreground" title={v.estimatedTime ? "Äldre besökstid är uppskattad; ny tid mäts när sidan är synlig." : "Uppmätt tid när sidan är synlig"}>{v.estimatedTime ? "≈ " : ""}{fmtDuration(v.totalSeconds)}{v.isReturning ? " · Återkommande" : ""}</span>
                        </td>
                      </>}
                    </tr>
                  ))}
                  {analysis.visitors.length === 0 && <tr><td colSpan={5} className="px-3 py-3 text-muted-foreground">Inga besökare i perioden</td></tr>}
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
                    <th className="text-right px-2 py-2 font-medium" title="Genomsnittligt hur långt ner besökarna scrollar">Scroll</th>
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
                      <td className="px-2 py-2 text-right tabular-nums text-muted-foreground" title={p.scroll ? `${p.scroll.readToEnd} av ${p.scroll.samples} uppmätta sidvisningar nådde minst ${READ_TO_END_PCT} %` : "Ingen scrolldata än"}>
                        {p.scroll ? `${p.scroll.avg} %` : "–"}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                        {Math.round(p.exitRate * 100)}%
                      </td>
                    </tr>
                  ))}
                  {analysis.topPages.length === 0 && (
                    <tr>
                      <td className="px-4 py-3 text-muted-foreground" colSpan={5}>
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
