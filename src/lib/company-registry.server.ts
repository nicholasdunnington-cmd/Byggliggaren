import { companySuggestions, interpretRegistry, toPeOrgNr, REGISTRY_MAX_AGE_MS, type CompanySuggestion } from "@/lib/company-registry";

const BASE = "https://apiafr.scb.se/v1";
const MAX_PER_CALL = 25;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** One SCB legal-entity lookup; `null` means the number is not in the register. */
async function lookup(peOrgNr: string): Promise<any | null> {
  const key = process.env["SCB_AFR_API_KEY"];
  if (!key) throw new Error("SCB-nyckel saknas");
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${BASE}/juridiskaenheter/${peOrgNr}/full`, { headers: { "X-API-Key": key, Accept: "application/json" } });
    if (res.status === 429 || res.status === 503) { await sleep((Number(res.headers.get("retry-after")) || 2) * 1000); continue; }
    if (res.status === 404) { await sleep(250); return null; }
    if (!res.ok) throw new Error(`SCB ${res.status}`);
    await sleep(250); // SCB tillåter högst 5 anrop per sekund
    return res.json();
  }
  throw new Error("SCB upptaget");
}

type Company = { id: string; org_nr: string | null };

/**
 * Re-checks the project's companies whose org.nr changed, that have never been checked, or whose check is older
 * than a week (or `forceIds`). Writes go through the service role; the caller has already been authorized.
 */
export async function refreshRegistryChecks(projectId: string, companies: Company[], forceIds: string[] = []) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { data: existing } = await db.from("company_registry_checks").select("company_id,org_hash,checked_at").eq("project_id", projectId);
  const byId = new Map<string, { org_hash: string; checked_at: string }>((existing ?? []).map((r: any) => [r.company_id, r]));
  const now = Date.now();
  let checked = 0;
  for (const c of companies) {
    if (checked >= MAX_PER_CALL) break;
    const pe = toPeOrgNr(c.org_nr);
    const hash = await sha(`${c.id}:${pe ?? (c.org_nr ?? "").trim()}`);
    const prev = byId.get(c.id);
    const recentlyChecked = prev && now - new Date(prev.checked_at).getTime() < 10 * 60 * 1000;
    const stale = !prev || prev.org_hash !== hash || now - new Date(prev.checked_at).getTime() > REGISTRY_MAX_AGE_MS
      || (forceIds.includes(c.id) && !recentlyChecked);
    if (!stale) continue;
    let row: Record<string, unknown>;
    if (!pe) {
      row = { status: "not_checkable", registered_name: null, f_skatt: null, company_status: null, bolagsverket_status: null, employer_status: null, vat_status: null, warnings: [], notes: [] };
    } else {
      checked++;
      try {
        const je = await lookup(pe);
        row = je ? interpretRegistry(je) : { status: "not_found", registered_name: null, f_skatt: null, company_status: null, bolagsverket_status: null, employer_status: null, vat_status: null, warnings: [], notes: [] };
      } catch (e) {
        console.error("registry check failed", c.id, e);
        if (prev && prev.org_hash === hash) continue; // behåll senaste lyckade kontroll
        row = { status: "error", registered_name: null, f_skatt: null, company_status: null, bolagsverket_status: null, employer_status: null, vat_status: null, warnings: [], notes: [] };
      }
    }
    await db.from("company_registry_checks").upsert({ company_id: c.id, project_id: projectId, org_hash: hash, checked_at: new Date().toISOString(), ...row }, { onConflict: "company_id" });
  }
}

const nameCache = new Map<string, { at: number; value: { name: string | null; warnings: string[]; vatStatus: string | null } }>();

const searchCache = new Map<string, { at: number; value: CompanySuggestion[] }>();
const searchRequests = new Map<string, number>();

export async function searchRegisteredCompanies(name: string, userId: string) {
  const query = name.trim();
  const cacheKey = query.toLocaleLowerCase("sv-SE");
  const now = Date.now();
  const hit = searchCache.get(cacheKey);
  if (hit && now - hit.at < 10 * 60 * 1000) return hit.value;
  if (now - (searchRequests.get(userId) ?? 0) < 600) throw new Error("Sökningen går för snabbt");
  if (searchRequests.size > 1000) searchRequests.clear();
  searchRequests.set(userId, now);
  const key = process.env["SCB_AFR_API_KEY"];
  if (!key) throw new Error("SCB-nyckel saknas");
  const response = await fetch(`${BASE}/juridiskaenheter/namn/${encodeURIComponent(query)}?limit=50`, {
    headers: { "X-API-Key": key, Accept: "application/json" },
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`SCB ${response.status}`);
  const value = companySuggestions(await response.json());
  if (searchCache.size > 500) searchCache.clear();
  searchCache.set(cacheKey, { at: now, value });
  return value;
}

/** Registered name and remarks for one org.nr, cached briefly so typing in a form never floods SCB. */
export async function lookupRegisteredCompany(pe: string) {
  const hit = nameCache.get(pe);
  if (hit && Date.now() - hit.at < 60 * 60 * 1000) return hit.value;
  const je = await lookup(pe);
  const r = je ? interpretRegistry(je) : null;
  const value = { name: r?.registered_name ?? null, warnings: r?.warnings ?? [], vatStatus: r?.vat_status ?? null };
  if (nameCache.size > 500) nameCache.clear();
  nameCache.set(pe, { at: Date.now(), value });
  return value;
}
