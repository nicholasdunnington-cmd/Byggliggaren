import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const EXCLUDED_EMAILS = new Set(["nicholas.dunnington@gmail.com"]);

const RANGE = z.object({ from: z.string(), to: z.string() });

function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

function sourceOf(referrer: string | null): string {
  const h = hostOf(referrer);
  if (!h) return "Direkt";
  if (h.includes("google")) return "Google";
  if (h.includes("bing")) return "Bing";
  if (h.includes("duckduckgo") || h.includes("yahoo") || h.includes("ecosia")) return "Andra sökmotorer";
  if (h.includes("chatgpt") || h.includes("openai") || h.includes("perplexity") || h.includes("claude")) return "AI-assistenter";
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

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

async function fetchAll<T>(table: string, columns: string, build?: (q: any) => any): Promise<T[]> {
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

export type ConversionFunnel = Awaited<ReturnType<typeof compute>>;

type Profile = { id: string; email: string | null; full_name: string | null; created_at: string };
type Project = {
  id: string;
  name: string | null;
  owner_id: string | null;
  created_at: string;
  active: boolean;
  stripe_subscription_id: string | null;
};

async function compute(from: string, to: string) {
  const [profiles, projects, receipts, checkIns, views] = await Promise.all([
    fetchAll<Profile>("profiles", "id,email,full_name,created_at"),
    fetchAll<Project>("projects", "id,name,owner_id,created_at,active,stripe_subscription_id"),
    fetchAll<{ project_id: string | null; created_at: string }>("receipts", "project_id,created_at"),
    fetchAll<{ project_id: string; ts: string }>("check_ins", "project_id,ts"),
    fetchAll<{ visitor_id: string; user_id: string | null; referrer: string | null; ts: string }>(
      "page_views",
      "visitor_id,user_id,referrer,ts",
    ),
  ]);

  const users = profiles.filter((p) => !(p.email && EXCLUDED_EMAILS.has(p.email.toLowerCase())));
  const userIds = new Set(users.map((u) => u.id));
  const ownedProjects = projects.filter((p) => p.owner_id && userIds.has(p.owner_id));

  // första betalning per projekt = aktivering
  const firstPayment = new Map<string, string>();
  for (const r of receipts) {
    if (!r.project_id) continue;
    const prev = firstPayment.get(r.project_id);
    if (!prev || r.created_at < prev) firstPayment.set(r.project_id, r.created_at);
  }

  // första incheckning per projekt
  const firstCheckin = new Map<string, string>();
  for (const c of checkIns) {
    const prev = firstCheckin.get(c.project_id);
    if (!prev || c.ts < prev) firstCheckin.set(c.project_id, c.ts);
  }

  // trafikkälla per besökare och användare
  const firstView = new Map<string, { referrer: string | null; ts: string }>();
  for (const v of views) {
    const prev = firstView.get(v.visitor_id);
    if (!prev || v.ts < prev.ts) firstView.set(v.visitor_id, { referrer: v.referrer, ts: v.ts });
  }
  const visitorSource = new Map<string, string>();
  for (const [id, f] of firstView) visitorSource.set(id, sourceOf(f.referrer));
  const userSource = new Map<string, string>();
  for (const v of views) {
    if (!v.user_id || userSource.has(v.user_id)) continue;
    const s = visitorSource.get(v.visitor_id);
    if (s) userSource.set(v.user_id, s);
  }

  // projekt per ägare
  const byOwner = new Map<string, Project[]>();
  for (const p of ownedProjects) {
    const list = byOwner.get(p.owner_id!) ?? [];
    list.push(p);
    byOwner.set(p.owner_id!, list);
  }

  type Journey = {
    userId: string;
    email: string | null;
    name: string | null;
    source: string;
    signupAt: string;
    projectAt: string | null;
    activatedAt: string | null;
    checkinAt: string | null;
    project: Project | null;
  };

  function journeyFor(u: Profile): Journey {
    const list = (byOwner.get(u.id) ?? []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
    const projectAt = list[0]?.created_at ?? null;
    let activatedAt: string | null = null;
    let activatedProject: Project | null = null;
    for (const p of list) {
      const pay = firstPayment.get(p.id);
      if (pay && (!activatedAt || pay < activatedAt)) {
        activatedAt = pay;
        activatedProject = p;
      }
    }
    let checkinAt: string | null = null;
    for (const p of list) {
      const ci = firstCheckin.get(p.id);
      if (ci && (!checkinAt || ci < checkinAt)) checkinAt = ci;
    }
    return {
      userId: u.id,
      email: u.email,
      name: u.full_name,
      source: userSource.get(u.id) ?? "Okänd",
      signupAt: u.created_at,
      projectAt,
      activatedAt,
      checkinAt,
      project: activatedProject ?? list[0] ?? null,
    };
  }

  const cohort = users.filter((u) => u.created_at >= from && u.created_at < to).map(journeyFor);
  const visitors = new Set(views.filter((v) => v.ts >= from && v.ts < to).map((v) => v.visitor_id)).size;

  const withProject = cohort.filter((j) => j.projectAt);
  const activated = cohort.filter((j) => j.activatedAt);
  const checkedIn = cohort.filter((j) => j.checkinAt);

  const steps = [
    { label: "Besök", value: visitors },
    { label: "Registrering", value: cohort.length },
    { label: "Skapat projekt", value: withProject.length },
    { label: "Aktiverat (betalt)", value: activated.length },
    { label: "Första incheckning", value: checkedIn.length },
  ].map((s, i, arr) => {
    const prev = i === 0 ? null : arr[i - 1].value;
    return {
      ...s,
      stepRate: prev ? Math.round((s.value / prev) * 100) : null,
      totalRate: arr[0].value ? Math.round((s.value / arr[0].value) * 100) : null,
      lost: prev !== null ? prev - s.value : null,
    };
  });

  const hours = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 3_600_000;
  const timing = {
    signupToProject: median(withProject.map((j) => hours(j.signupAt, j.projectAt!))),
    projectToActivation: median(
      activated.filter((j) => j.projectAt).map((j) => hours(j.projectAt!, j.activatedAt!)),
    ),
    activationToCheckin: median(
      checkedIn.filter((j) => j.activatedAt).map((j) => hours(j.activatedAt!, j.checkinAt!)),
    ),
    signupToCheckin: median(checkedIn.map((j) => hours(j.signupAt, j.checkinAt!))),
  };

  // per källa
  const sourceMap = new Map<
    string,
    { source: string; visitors: number; signups: number; projects: number; activated: number; checkins: number }
  >();
  const bumpSource = (key: string) =>
    sourceMap.get(key) ??
    sourceMap
      .set(key, { source: key, visitors: 0, signups: 0, projects: 0, activated: 0, checkins: 0 })
      .get(key)!;
  for (const [id, s] of visitorSource) {
    const f = firstView.get(id)!;
    if (f.ts < from || f.ts >= to) continue;
    bumpSource(s).visitors++;
  }
  for (const j of cohort) {
    const row = bumpSource(j.source);
    row.signups++;
    if (j.projectAt) row.projects++;
    if (j.activatedAt) row.activated++;
    if (j.checkinAt) row.checkins++;
  }
  const bySource = [...sourceMap.values()]
    .map((r) => ({ ...r, rate: r.signups ? Math.round((r.checkins / r.signups) * 100) : null }))
    .sort((a, b) => b.checkins - a.checkins || b.signups - a.signups || b.visitors - a.visitors);

  // kohorter per månad (12 senaste)
  const nowKey = monthKey(new Date().toISOString());
  const monthKeys: string[] = [];
  for (let i = 11; i >= 0; i--) monthKeys.push(addMonths(nowKey, -i));
  const allJourneys = users.map(journeyFor);
  const byMonth = monthKeys.map((m) => {
    const c = allJourneys.filter((j) => monthKey(j.signupAt) === m);
    const ci = c.filter((j) => j.checkinAt).length;
    return {
      month: m,
      signups: c.length,
      projects: c.filter((j) => j.projectAt).length,
      activated: c.filter((j) => j.activatedAt).length,
      checkins: ci,
      rate: c.length ? Math.round((ci / c.length) * 100) : null,
    };
  });

  // fastnat: betalt men aldrig checkat in
  const nowMs = Date.now();
  const stuck = allJourneys
    .filter((j) => j.activatedAt && !j.checkinAt)
    .map((j) => ({
      email: j.email,
      name: j.name,
      projectName: j.project?.name ?? null,
      projectId: j.project?.id ?? null,
      activatedAt: j.activatedAt!,
      daysSince: Math.floor((nowMs - new Date(j.activatedAt!).getTime()) / 86_400_000),
      active: !!j.project?.active,
    }))
    .sort((a, b) => b.daysSince - a.daysSince)
    .slice(0, 25);

  // registrerade utan projekt
  const noProject = allJourneys
    .filter((j) => !j.projectAt)
    .map((j) => ({
      email: j.email,
      name: j.name,
      source: j.source,
      signupAt: j.signupAt,
      daysSince: Math.floor((nowMs - new Date(j.signupAt).getTime()) / 86_400_000),
    }))
    .sort((a, b) => a.daysSince - b.daysSince)
    .slice(0, 25);

  const insights: string[] = [];
  const worst = steps
    .slice(1)
    .filter((s) => s.stepRate !== null)
    .sort((a, b) => (a.stepRate ?? 100) - (b.stepRate ?? 100))[0];
  if (worst) insights.push(`Största tappet sker vid "${worst.label}" – ${worst.stepRate}% går vidare (${worst.lost} tappas).`);
  if (timing.activationToCheckin !== null) {
    insights.push(
      `Från betalning till första incheckning tar det i median ${Math.round(timing.activationToCheckin)} timmar.`,
    );
  }
  const bestSource = bySource.find((s) => s.checkins > 0);
  if (bestSource) {
    insights.push(`${bestSource.source} ger flest kunder ända fram till första incheckning (${bestSource.checkins}).`);
  }
  if (stuck.length) {
    insights.push(`${stuck.length} betalande projekt har aldrig fått en incheckning – störst risk för churn.`);
  }

  return {
    period: { from, to },
    steps,
    timing,
    bySource,
    byMonth,
    stuck,
    noProject,
    insights,
  };
}

export const adminConversionFunnel = createServerFn({ method: "GET" })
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
