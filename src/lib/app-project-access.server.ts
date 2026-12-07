import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { canPreregisterAppWorker, scopedCompanyIds } from "./app-project-access";
import { analyzeAttendance, validatedAttendancePairs } from "./attendance-analysis";
import { documentAccess } from "./document-retention";

type Context = { supabase: SupabaseClient<Database>; userId: string };
async function identity(context: Context) {
  const { data, error } = await context.supabase.auth.getUser();
  if (error || !data.user?.email || !data.user.email_confirmed_at || data.user.id !== context.userId) throw new Error("Logga in med din bekräftade e-postadress.");
  return data.user.email.toLowerCase();
}
async function db() { return (await import("@/integrations/supabase/client.server")).supabaseAdmin; }
async function owner(context: Context, projectId: string) {
  const { data } = await context.supabase.from("projects").select("id,owner_id,site_brand").eq("id", projectId).maybeSingle();
  if (!data || data.site_brand !== "byggliggaren" || data.owner_id !== context.userId) throw new Error("Endast projektets ägare kan hantera appbehörigheter.");
}
async function member(context: Context, projectId: string) {
  const email = await identity(context);
  const { data, error } = await context.supabase.from("app_project_access").select("*").eq("project_id", projectId).eq("invited_email", email).is("revoked_at", null).maybeSingle();
  if (error || !data || (data.user_id !== null && data.user_id !== context.userId)) throw new Error("Du har inte appbehörighet till projektet.");
  const admin = await db();
  if (data.user_id === null) {
    const result = await admin.from("app_project_access").update({ user_id: context.userId, accepted_at: new Date().toISOString() }).eq("id", data.id).is("user_id", null).is("revoked_at", null).select("id").maybeSingle();
    if (result.error || !result.data) throw new Error("Inbjudan har ändrats. Öppna projektet igen.");
  }
  const { data: project } = await admin.from("projects").select("id,name,address,active,site_brand,documents_addon_active,documents_retention_until").eq("id", projectId).maybeSingle();
  if (!project || project.site_brand !== "byggliggaren") throw new Error("Byggprojektet hittades inte.");
  return { access: data, project, admin };
}
async function pageRows<T>(load: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const result: T[] = [];
  for (let from = 0; ; from += 1000) {
    const page = await load(from, from + 999);
    if (page.error) throw new Error("Projektuppgifterna kunde inte hämtas.");
    result.push(...(page.data ?? []));
    if ((page.data?.length ?? 0) < 1000) return result;
  }
}

export async function listAppProjects(context: Context) {
  const email = await identity(context);
  const { data, error } = await context.supabase.from("app_project_access").select("project_id,role,user_id").eq("invited_email", email).is("revoked_at", null);
  if (error) throw new Error("Appprojekten kunde inte hämtas.");
  const rows = (data ?? []).filter(r => r.user_id === null || r.user_id === context.userId);
  if (!rows.length) return [];
  const admin = await db();
  const { data: projects } = await admin.from("projects").select("id,name,active").eq("site_brand", "byggliggaren").in("id", rows.map(r => r.project_id));
  return (projects ?? []).map(p => ({ ...p, role: rows.find(r => r.project_id === p.id)?.role === "contractor" ? "contractor" as const : "builder" as const }));
}

export async function manageAppAccess(context: Context, data: { projectId: string; email: string; role: "builder" | "contractor"; companyId?: string }) {
  await owner(context, data.projectId);
  const admin = await db();
  const { error } = await admin.from("app_project_access").upsert({ project_id: data.projectId, invited_email: data.email.toLowerCase(), role: data.role, company_id: data.role === "contractor" ? data.companyId ?? null : null, invited_by: context.userId, user_id: null, accepted_at: null, revoked_at: null }, { onConflict: "project_id,invited_email" });
  if (error) throw new Error("Behörigheten kunde inte sparas. Kontrollera e-postadress och företagets organisationsnummer.");
  return { ok: true };
}
export async function appAccessSettings(context: Context, projectId: string) {
  await owner(context, projectId);
  const [members, companies] = await Promise.all([
    context.supabase.from("app_project_access").select("id,invited_email,role,company_id,accepted_at").eq("project_id", projectId).is("revoked_at", null).order("created_at"),
    context.supabase.from("companies").select("id,name,org_nr").eq("project_id", projectId).order("name"),
  ]);
  if (members.error || companies.error) throw new Error("Appbehörigheterna kunde inte hämtas.");
  return { members: members.data ?? [], companies: companies.data ?? [] };
}
export async function revokeAppAccess(context: Context, projectId: string, memberId: string) {
  await owner(context, projectId);
  const { error } = await (await db()).from("app_project_access").update({ revoked_at: new Date().toISOString() }).eq("id", memberId).eq("project_id", projectId);
  if (error) throw new Error("Behörigheten kunde inte tas bort.");
  return { ok: true };
}

export async function appProjectOverview(context: Context, projectId: string, page: number) {
  const { access, project, admin } = await member(context, projectId);
  const companies = await pageRows((from, to) => admin.from("companies").select("id,name,org_nr").eq("project_id", projectId).order("id").range(from, to));
  const isContractor = access.role === "contractor";
  const ids = isContractor ? scopedCompanyIds(companies, access.company_id ?? "") : companies.map(c => c.id);
  const employees = ids.length ? await pageRows((from, to) => admin.from("employees").select("id,name,company_id").in("company_id", ids).order("id").range(from, to)) : [];
  const employeeIds = employees.map(e => e.id);
  const events = employeeIds.length ? await pageRows((from, to) => admin.from("check_ins").select("id,employee_id,type,ts").eq("project_id", projectId).in("employee_id", employeeIds).order("ts").order("id").range(from, to)) : [];
  const latest = new Map<string, string>();
  for (const e of events) latest.set(e.employee_id, e.type);
  const counts = new Map<string, number>();
  for (const e of employees) if (latest.get(e.id) === "in") counts.set(e.company_id, (counts.get(e.company_id) ?? 0) + 1);
  const attendance = companies.filter(c => (counts.get(c.id) ?? 0) > 0).map(c => ({ company: c.name, count: counts.get(c.id) ?? 0 }));
  if (isContractor) {
    const reviews = await pageRows((from, to) => admin.from("attendance_reviews").select("fingerprint").eq("project_id", projectId).order("id").range(from, to));
    const issues = analyzeAttendance(events, new Set(reviews.map(r => r.fingerprint)));
    const pairs = validatedAttendancePairs(events, issues);
    const totals = new Map<string, number>();
    for (let index = 0; index < pairs.length; index += 2) {
      const start = pairs[index], end = pairs[index + 1];
      if (start && end) totals.set(start.employee_id, (totals.get(start.employee_id) ?? 0) + (Date.parse(end.ts) - Date.parse(start.ts)) / 3600000);
    }
    return { project, role: "contractor" as const, attendance, companyName: companies.find(c => c.id === access.company_id)?.name ?? "Företaget", workers: employees.map(e => ({ id: e.id, name: e.name, onSite: latest.get(e.id) === "in", hours: Math.round((totals.get(e.id) ?? 0) * 100) / 100, unresolved: issues.some(i => i.employee_id === e.id && i.blocking && !i.reviewed) })), entries: [], rounds: [], hasMore: false };
  }
  const readable = documentAccess(project).readable;
  const entries = readable ? await admin.from("project_diary_entries").select("id,entry_date,work,obstacles,weather,incidents,instructions,deliveries").eq("project_id", projectId).order("entry_date", { ascending: false }).range(page * 20, page * 20 + 20) : { data: [], error: null };
  const rounds = readable ? await admin.from("safety_rounds").select("id,round_no,round_date,signed_name,signed_at,items,note,responsible_name,rep_name").eq("project_id", projectId).eq("status", "signed").order("round_date", { ascending: false }).range(page * 20, page * 20 + 20) : { data: [], error: null };
  if (entries.error || rounds.error) throw new Error("Rapporter och protokoll kunde inte hämtas.");
  return { project, role: "builder" as const, attendance, companyName: "", workers: [], entries: (entries.data ?? []).slice(0, 20), rounds: (rounds.data ?? []).slice(0, 20), hasMore: (entries.data?.length ?? 0) > 20 || (rounds.data?.length ?? 0) > 20 };
}

export async function preregisterAppWorker(context: Context, data: { projectId: string; name: string; personalNumber: string; phone: string }) {
  const { access, project, admin } = await member(context, data.projectId);
  if (!canPreregisterAppWorker(access.role as "builder" | "contractor") || !access.company_id || !project.active) throw new Error("Du får inte föranmäla personal i projektet.");
  const { data: company } = await admin.from("companies").select("id,project_id,org_nr").eq("id", access.company_id).eq("project_id", project.id).maybeSingle();
  if (!company?.org_nr || company.org_nr.replace(/\D/g, "").length !== 10) throw new Error("Företagsbehörigheten behöver uppdateras av projektägaren.");
  const { data: existing } = await admin.from("employees").select("id").eq("company_id", company.id).eq("personal_number", data.personalNumber).limit(1);
  if (existing?.length) throw new Error("Personen finns redan i företagets lista.");
  const { error } = await admin.from("employees").insert({ company_id: company.id, name: data.name, personal_number: data.personalNumber, phone: data.phone, role: "" });
  if (error) throw new Error("Personen kunde inte föranmälas.");
  return { ok: true };
}