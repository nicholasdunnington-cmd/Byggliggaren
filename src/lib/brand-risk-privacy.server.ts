import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { normalizeName, normalizePhone, type PrivacyIndex } from "./brand-risk.server";

const PAGE = 1000;
const MAX_ROWS = 50000;

async function readAll<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await read(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

const GENERIC = new Set(["bygg ab", "test ab", "testföretag ab", "mitt företag", "företaget ab", "exempel ab"]);

/** Loads registered names/contacts for exposure matching. Projects owned by admins are demo data and excluded. */
export async function loadPrivacyIndex(): Promise<PrivacyIndex> {
  const admins = new Set((await readAll<{ user_id: string }>((f, t) => supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin").order("id").range(f, t))).map((r) => r.user_id));
  const projects = await readAll<{ id: string; owner_id: string | null }>((f, t) => supabaseAdmin.from("projects").select("id, owner_id").order("id").range(f, t));
  const demoProjects = new Set(projects.filter((p) => p.owner_id && admins.has(p.owner_id)).map((p) => p.id));
  const companies = await readAll<{ id: string; project_id: string; name: string; org_nr: string }>((f, t) => supabaseAdmin.from("companies").select("id, project_id, name, org_nr").order("id").range(f, t));
  const realCompanies = companies.filter((c) => !demoProjects.has(c.project_id));
  const realCompanyIds = new Set(realCompanies.map((c) => c.id));
  const employees = await readAll<{ company_id: string; name: string; email: string; phone: string }>((f, t) => supabaseAdmin.from("employees").select("company_id, name, email, phone").order("id").range(f, t));
  const profiles = await readAll<{ id: string; full_name: string | null; email: string | null }>((f, t) => supabaseAdmin.from("profiles").select("id, full_name, email").order("id").range(f, t));

  const index: PrivacyIndex = { names: new Set(), companies: new Set(), emails: new Set(), phones: new Set(), orgNrs: new Set(), maxWords: 2 };
  const addName = (raw: string | null | undefined, set: Set<string>, minLen: number) => {
    const n = normalizeName(raw ?? "");
    const words = n.split(" ").filter(Boolean);
    if (words.length < 2 || words.length > 6 || n.length < minLen || GENERIC.has(n)) return;
    set.add(words.join(" "));
    index.maxWords = Math.max(index.maxWords, words.length);
  };
  for (const e of employees) {
    if (!realCompanyIds.has(e.company_id)) continue;
    addName(e.name, index.names, 6);
    if (e.email?.includes("@")) index.emails.add(e.email.trim().toLowerCase());
    const ph = normalizePhone(e.phone ?? "");
    if (ph.length >= 9) index.phones.add(ph);
  }
  for (const p of profiles) {
    if (admins.has(p.id)) continue;
    addName(p.full_name, index.names, 6);
    if (p.email?.includes("@")) index.emails.add(p.email.trim().toLowerCase());
  }
  for (const c of realCompanies) {
    addName(c.name, index.companies, 8);
    const digits = (c.org_nr ?? "").replace(/\D/g, "").slice(-10);
    if (digits.length === 10) index.orgNrs.add(digits);
  }
  return index;
}
