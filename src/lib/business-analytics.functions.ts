import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const EXCLUDED_EMAILS = new Set(["nicholas.dunnington@gmail.com"]);

const RANGE = z.object({
  from: z.string(),
  to: z.string(),
});

function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

/** Trafikkälla ur referrer – återanvänder samma logik som registreringskällor. */
function sourceOf(referrer: string | null): string {
  const h = hostOf(referrer);
  if (!h) return "Direkt";
  if (h.includes("google")) return "Google";
  if (h.includes("bing")) return "Bing";
  if (h.includes("duckduckgo") || h.includes("yahoo") || h.includes("ecosia")) return "Andra sökmotorer";
  if (h.includes("facebook") || h.includes("instagram") || h === "fb.com") return "Meta";
  if (h.includes("linkedin")) return "LinkedIn";
  if (h.includes("byggliggaren") || h.includes("personalliggare.io") || h.includes("lovable")) return "Intern";
  return "Hänvisning";
}

function monthKey(iso: string) {
  return iso.slice(0, 7);
}

function addMonths(key: string, n: number) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function fetchAll<T>(
  table: string,
  columns: string,
  build?: (q: any) => any,
): Promise<T[]> {
  const out: T[] = [];
  const size = 1000;
  for (let page = 0; page < 40; page++) {
    let q = (supabaseAdmin as any).from(table).select(columns).range(page * size, page * size + size - 1);
    if (build) q = build(q);
    const { data, error } = await q;
    if (error) throw new Error(`${table}: ${error.message}`);
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < size) break;
  }
  return out;
}

export type BusinessAnalytics = Awaited<ReturnType<typeof compute>>;

async function compute(from: string, to: string) {
  const fromMs = new Date(from).getTime();
  const toMs = new Date(to).getTime();
  const spanMs = Math.max(toMs - fromMs, 86_400_000);
  const prevFrom = new Date(fromMs - spanMs).toISOString();
  const prevTo = from;

  const [profiles, projects, employees, recommendations, logins, checkIns, views] = await Promise.all([
    fetchAll<{ id: string; email: string | null; full_name: string | null; created_at: string }>(
      "profiles",
      "id,email,full_name,created_at",
    ),
    fetchAll<{
      id: string;
      owner_id: string | null;
      active: boolean;
      created_at: string;
      stripe_subscription_id: string | null;
      current_period_end: string | null;
      cancel_reason_at: string | null;
    }>("projects", "id,owner_id,active,created_at,stripe_subscription_id,current_period_end,cancel_reason_at"),
    fetchAll<{ id: string; company_id: string; created_at: string }>("employees", "id,company_id,created_at"),
    fetchAll<{
      id: string;
      sender_user_id: string | null;
      sender_email: string | null;
      sender_name: string;
      recipient_email: string;
      visit_count: number;
      created_at: string;
    }>("recommendations", "id,sender_user_id,sender_email,sender_name,recipient_email,visit_count,created_at"),
    fetchAll<{ project_id: string; user_id: string; ts: string }>("project_logins", "project_id,user_id,ts"),
    fetchAll<{ employee_id: string; project_id: string; ts: string }>("check_ins", "employee_id,project_id,ts"),
    fetchAll<{ visitor_id: string; referrer: string | null; ts: string; user_id: string | null; path: string }>(
      "page_views",
      "visitor_id,referrer,ts,user_id,path",
      (q) => q.gte("ts", prevFrom).lte("ts", to),
    ),
  ]);

  const users = profiles.filter((p) => !(p.email && EXCLUDED_EMAILS.has(p.email.toLowerCase())));
  const userIds = new Set(users.map((u) => u.id));
  const emailToUser = new Map(users.filter((u) => u.email).map((u) => [u.email!.toLowerCase(), u]));
  const ownedProjects = projects.filter((p) => p.owner_id && userIds.has(p.owner_id));

  // --- kund-/projektaggregat per användare
  type Cust = { projects: typeof ownedProjects; first: string | null; firstActivated: string | null; active: boolean };
  const byOwner = new Map<string, Cust>();
  for (const p of ownedProjects) {
    const o = p.owner_id!;
    const c = byOwner.get(o) ?? { projects: [], first: null, firstActivated: null, active: false };
    c.projects.push(p);
    if (!c.first || p.created_at < c.first) c.first = p.created_at;
    const activated = !!p.stripe_subscription_id || p.active;
    if (activated && (!c.firstActivated || p.created_at < c.firstActivated)) c.firstActivated = p.created_at;
    if (p.active) c.active = true;
    byOwner.set(o, c);
  }

  const inRange = (ts: string | null | undefined, a = from, b = to) => !!ts && ts >= a && ts < b;

  // --- besökare
  const visitorsIn = (a: string, b: string) =>
    new Set(views.filter((v) => v.ts >= a && v.ts < b).map((v) => v.visitor_id)).size;

  // --- aktiva arbetare (incheckade i perioden)
  const activeWorkers = (a: string, b: string) =>
    new Set(checkIns.filter((c) => c.ts >= a && c.ts < b).map((c) => c.employee_id)).size;

  const activeProjectsAt = ownedProjects.filter((p) => p.active).length;

  // --- retention (aktivitet = incheckning eller projektinloggning)
  const activityByOwner = new Map<string, Set<string>>();
  const projectOwner = new Map(ownedProjects.map((p) => [p.id, p.owner_id!]));
  const addActivity = (projectId: string, ts: string) => {
    const owner = projectOwner.get(projectId);
    if (!owner) return;
    const set = activityByOwner.get(owner) ?? new Set<string>();
    set.add(monthKey(ts));
    activityByOwner.set(owner, set);
  };
  for (const c of checkIns) addActivity(c.project_id, c.ts);
  for (const l of logins) addActivity(l.project_id, l.ts);

  const nowKey = monthKey(new Date().toISOString());
  function retentionAt(offset: number, cohortFilter?: (start: string) => boolean) {
    let eligible = 0;
    let retained = 0;
    for (const [owner, c] of byOwner) {
      if (!c.firstActivated) continue;
      if (cohortFilter && !cohortFilter(c.firstActivated)) continue;
      const start = monthKey(c.firstActivated);
      const target = addMonths(start, offset);
      if (target > nowKey) continue; // ännu inte mätbart
      eligible++;
      const months = activityByOwner.get(owner);
      const activeSubscription = c.projects.some(
        (p) => p.active || (p.current_period_end && monthKey(p.current_period_end) >= target),
      );
      if ((months && months.has(target)) || (offset > 0 && activeSubscription && months && months.size > 0 && target <= nowKey && c.active)) {
        retained++;
      }
    }
    return { eligible, retained, rate: eligible ? Math.round((retained / eligible) * 100) : null };
  }

  const retention = [0, 1, 2, 5].map((offset) => ({
    label: `M${offset + 1}`,
    ...retentionAt(offset),
  }));

  const prevMonthStart = addMonths(nowKey, -1);
  const m2Now = retentionAt(1);
  const m2Prev = retentionAt(1, (start) => monthKey(start) < prevMonthStart);

  // --- funnel för perioden
  const signups = users.filter((u) => inRange(u.created_at));
  const signupCustomers = signups.filter((u) => byOwner.has(u.id));
  const signupActivated = signups.filter((u) => byOwner.get(u.id)?.firstActivated);
  const signupActive = signups.filter((u) => byOwner.get(u.id)?.active);
  const visitors = visitorsIn(from, to);

  const funnel = [
    { label: "Besökare", value: visitors },
    { label: "Registreringar", value: signups.length },
    { label: "Kunder (skapat projekt)", value: signupCustomers.length },
    { label: "Aktiverat projekt", value: signupActivated.length },
    { label: "Aktiva kunder", value: signupActive.length },
  ];

  // --- attribution: första sidvisningen per besökare i perioden
  const firstView = new Map<string, { referrer: string | null; ts: string }>();
  for (const v of views) {
    const prev = firstView.get(v.visitor_id);
    if (!prev || v.ts < prev.ts) firstView.set(v.visitor_id, { referrer: v.referrer, ts: v.ts });
  }
  const visitorSource = new Map<string, string>();
  for (const [id, f] of firstView) visitorSource.set(id, sourceOf(f.referrer));

  // koppla användare -> källa via visitor_id i page_views
  const userSource = new Map<string, string>();
  for (const v of views) {
    if (!v.user_id || userSource.has(v.user_id)) continue;
    const s = visitorSource.get(v.visitor_id);
    if (s) userSource.set(v.user_id, s);
  }

  const acqMap = new Map<string, { visitors: number; signups: number; customers: number; projects: number }>();
  const bump = (key: string) =>
    acqMap.get(key) ?? acqMap.set(key, { visitors: 0, signups: 0, customers: 0, projects: 0 }).get(key)!;
  for (const [id, s] of visitorSource) {
    const f = firstView.get(id)!;
    if (f.ts < from) continue;
    bump(s).visitors++;
  }
  for (const u of signups) {
    const s = userSource.get(u.id) ?? "Okänd";
    const row = bump(s);
    row.signups++;
    const c = byOwner.get(u.id);
    if (c) {
      row.customers++;
      row.projects += c.projects.filter((p) => inRange(p.created_at)).length;
    }
  }
  const acquisition = [...acqMap.entries()]
    .map(([source, v]) => ({ source, ...v }))
    .sort((a, b) => b.customers - a.customers || b.visitors - a.visitors);

  // --- repeat customers
  const counts = [...byOwner.values()].map((c) => c.projects.length);
  const repeat = {
    one: counts.filter((n) => n === 1).length,
    two: counts.filter((n) => n === 2).length,
    threePlus: counts.filter((n) => n >= 3).length,
    rate: counts.length ? Math.round((counts.filter((n) => n >= 2).length / counts.length) * 100) : null,
  };
  const projectsFromRepeat = ownedProjects.filter((p) => {
    const c = byOwner.get(p.owner_id!);
    return c && c.projects.length >= 2 && c.first !== p.created_at;
  }).length;

  // --- referrals
  const recIn = recommendations.filter((r) => inRange(r.created_at));
  const referredSignups = recommendations.filter((r) => {
    const u = emailToUser.get(r.recipient_email.toLowerCase());
    return !!u;
  });
  const referredCustomers = referredSignups.filter((r) => {
    const u = emailToUser.get(r.recipient_email.toLowerCase())!;
    return byOwner.has(u.id);
  });
  const topReferrerMap = new Map<string, { name: string; recommendations: number; customers: number }>();
  for (const r of recommendations) {
    const key = r.sender_email?.toLowerCase() || r.sender_user_id || r.sender_name;
    const row = topReferrerMap.get(key) ?? { name: r.sender_name || r.sender_email || "Okänd", recommendations: 0, customers: 0 };
    row.recommendations++;
    const u = emailToUser.get(r.recipient_email.toLowerCase());
    if (u && byOwner.has(u.id)) row.customers++;
    topReferrerMap.set(key, row);
  }
  const referrals = {
    total: recommendations.length,
    inPeriod: recIn.length,
    signups: referredSignups.length,
    customers: referredCustomers.length,
    conversion: recommendations.length
      ? Math.round((referredCustomers.length / recommendations.length) * 100)
      : null,
    top: [...topReferrerMap.values()].sort((a, b) => b.customers - a.customers || b.recommendations - a.recommendations).slice(0, 8),
  };

  // --- trender per månad (12 senaste)
  const months: string[] = [];
  for (let i = 11; i >= 0; i--) months.push(addMonths(nowKey, -i));
  const trend = months.map((m) => {
    const newCustomers = [...byOwner.values()].filter((c) => c.first && monthKey(c.first) === m).length;
    const newProjects = ownedProjects.filter((p) => monthKey(p.created_at) === m).length;
    const activeUsers = new Set(logins.filter((l) => monthKey(l.ts) === m).map((l) => l.user_id)).size;
    const activeWorkersM = new Set(checkIns.filter((c) => monthKey(c.ts) === m).map((c) => c.employee_id)).size;
    return { month: m, newCustomers, newProjects, activeUsers, activeWorkers: activeWorkersM };
  });

  // --- veckoserie från juni 2026 + prognos
  const WEEK = 7 * 86_400_000;
  const nowMs = Date.now();
  const lostAt = (p: (typeof ownedProjects)[number]): number | null => {
    if (p.active) return null;
    const d = p.current_period_end ?? p.cancel_reason_at ?? p.created_at;
    return Math.min(new Date(d).getTime(), nowMs);
  };
  const start0 = new Date("2026-06-01T00:00:00Z").getTime(); // måndag
  const weekStarts: number[] = [];
  for (let t = start0; t <= nowMs; t += WEEK) weekStarts.push(t);
  const custEntries = [...byOwner.values()].filter((c) => c.first);
  const custLost = (c: (typeof custEntries)[number]): number | null => {
    if (c.active) return null;
    const ls = c.projects.map(lostAt).filter((x): x is number => x !== null);
    return ls.length ? Math.max(...ls) : null;
  };
  const weekly = weekStarts.map((ws) => {
    const we = ws + WEEK;
    const inW = (t: number | null) => t !== null && t >= ws && t < we;
    const pc = (p: (typeof ownedProjects)[number]) => new Date(p.created_at).getTime();
    const cc = (c: (typeof custEntries)[number]) => new Date(c.first!).getTime();
    const endT = Math.min(we, nowMs);
    return {
      week: new Date(ws).toISOString().slice(5, 10),
      newProjects: ownedProjects.filter((p) => inW(pc(p))).length,
      lostProjects: -ownedProjects.filter((p) => inW(lostAt(p))).length,
      totalProjects: ownedProjects.filter((p) => pc(p) < endT && !((lostAt(p) ?? Infinity) < endT)).length,
      newCustomers: custEntries.filter((c) => inW(cc(c))).length,
      lostCustomers: -custEntries.filter((c) => inW(custLost(c))).length,
      totalCustomers: custEntries.filter((c) => cc(c) < endT && !((custLost(c) ?? Infinity) < endT)).length,
    };
  });
  // Snitt netto senaste 2 hela veckorna (14 dagar bakåt)
  const f14 = nowMs - 14 * 86_400_000;
  const new14 = ownedProjects.filter((p) => new Date(p.created_at).getTime() >= f14).length;
  const lost14 = ownedProjects.filter((p) => (lostAt(p) ?? -1) >= f14).length;
  const netPerWeek = (new14 - lost14) / 2;
  const LIFE = 182.5 * 86_400_000;
  const activeNow = ownedProjects.filter((p) => lostAt(p) === null);
  const forecastAt = (months: number) => {
    const T = nowMs + months * 30.44 * 86_400_000;
    const existing = activeNow.filter((p) => new Date(p.created_at).getTime() + LIFE > T).length;
    // nya projekt tillkommer kontinuerligt, vart och ett ligger kvar 6 mån
    const windowDays = Math.min(T - nowMs, LIFE) / WEEK;
    return Math.max(0, Math.round(existing + Math.max(0, netPerWeek) * windowDays));
  };
  const projectForecast = {
    netPerWeek: Math.round(netPerWeek * 10) / 10,
    new14,
    lost14,
    activeNow: activeNow.length,
    m3: forecastAt(3),
    m6: forecastAt(6),
    m9: forecastAt(9),
  };

  // --- KPI + jämförelse mot föregående period
  const kpi = {
    visitors: { value: visitors, prev: visitorsIn(prevFrom, prevTo) },
    signups: { value: signups.length, prev: users.filter((u) => inRange(u.created_at, prevFrom, prevTo)).length },
    newCustomers: {
      value: [...byOwner.values()].filter((c) => inRange(c.first)).length,
      prev: [...byOwner.values()].filter((c) => inRange(c.first, prevFrom, prevTo)).length,
    },
    newProjects: {
      value: ownedProjects.filter((p) => inRange(p.created_at)).length,
      prev: ownedProjects.filter((p) => inRange(p.created_at, prevFrom, prevTo)).length,
    },
    activeCustomers: { value: [...byOwner.values()].filter((c) => c.active).length, prev: null as number | null },
    activeWorkers: { value: activeWorkers(from, to), prev: activeWorkers(prevFrom, prevTo) },
    m2Retention: { value: m2Now.rate, prev: m2Prev.rate },
    repeatCustomers: { value: repeat.rate, prev: null as number | null },
    referrals: { value: recIn.length, prev: recommendations.filter((r) => inRange(r.created_at, prevFrom, prevTo)).length },
  };

  const totals = {
    totalCustomers: byOwner.size,
    totalProjects: ownedProjects.length,
    activeProjects: activeProjectsAt,
    totalWorkers: employees.length,
    activeWorkers: kpi.activeWorkers.value,
    avgWorkersPerProject: ownedProjects.length ? Number((employees.length / ownedProjects.length).toFixed(1)) : null,
    avgProjectsPerCustomer: byOwner.size ? Number((ownedProjects.length / byOwner.size).toFixed(1)) : null,
  };

  // --- insights (endast beräkningsbara)
  const insights: string[] = [];
  const topSource = acquisition.find((a) => a.customers > 0);
  if (topSource) insights.push(`${topSource.source} gav flest nya kunder under perioden (${topSource.customers}).`);
  if (m2Now.rate !== null && m2Prev.rate !== null && m2Now.rate !== m2Prev.rate) {
    insights.push(
      `M2-retention ${m2Now.rate > m2Prev.rate ? "ökade" : "minskade"} från ${m2Prev.rate}% till ${m2Now.rate}%.`,
    );
  }
  if (ownedProjects.length && projectsFromRepeat) {
    insights.push(
      `Återkommande kunder står för ${Math.round((projectsFromRepeat / ownedProjects.length) * 100)}% av alla projekt.`,
    );
  }
  if (kpi.referrals.value || kpi.referrals.prev) {
    insights.push(
      `Rekommendationer: ${kpi.referrals.value} under perioden mot ${kpi.referrals.prev} föregående period.`,
    );
  }
  if (kpi.visitors.prev) {
    const diff = Math.round(((kpi.visitors.value - kpi.visitors.prev) / kpi.visitors.prev) * 100);
    insights.push(`Besökare ${diff >= 0 ? "+" : ""}${diff}% jämfört med föregående period.`);
  }

  const missing: string[] = [];
  if (acqMap.get("Okänd")?.signups) {
    missing.push(
      `${acqMap.get("Okänd")!.signups} registrering(ar) saknar trafikkälla (ingen sidvisning kopplad till kontot).`,
    );
  }

  return {
    period: { from, to, prevFrom, prevTo },
    kpi,
    funnel,
    acquisition,
    totals,
    retention,
    repeat: { ...repeat, projectsFromRepeat },
    referrals,
    trend,
    weekly,
    projectForecast,
    insights,
    missing,
  };
}

export const adminBusinessAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => RANGE.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: role } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!role) throw new Error("Forbidden");
    return compute(data.from, data.to);
  });
