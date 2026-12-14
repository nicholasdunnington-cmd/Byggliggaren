import { aeToRow, isOldStart, isValidEmail, needsGoogleLookup, pickEmail, scbSearchTerm, SCB_SNI_CODES, type ScbAe } from "@/lib/scb-restaurants";

import { anyCompanyNameMatches } from "@/lib/company-name-match";

const BASE = "https://apiafr.scb.se/v1";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** SCB:s svarskod följer med felet, så att en hämtning kan skilja ett saknat ställe från ett tillfälligt stopp. */
export class ScbHttpError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function scbGet(path: string): Promise<any> {
  const key = process.env["SCB_AFR_API_KEY"];
  if (!key) throw new Error("SCB-nyckel saknas");
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`${BASE}${path}`, { headers: { "X-API-Key": key, Accept: "application/json" } });
    if (res.status === 429 || res.status === 503) {
      await sleep((Number(res.headers.get("retry-after")) || 2) * 1000);
      continue;
    }
    if (!res.ok) throw new ScbHttpError(`SCB svarade ${res.status} för ${path.split("?")[0]}`, res.status);
    await sleep(250); // max 5 anrop/sekund
    return res.json();
  }
  throw new Error("SCB begränsar anropen just nu, försök igen senare");
}

export async function paginate(path: string, listKey: string): Promise<any[]> {
  const out: any[] = [];
  let cursor: number | null = null;
  for (let i = 0; i < 50; i++) {
    const data: any = await scbGet(`${path}?limit=5000${cursor != null ? `&cursorId=${cursor}` : ""}`);
    out.push(...(data[listKey] ?? []));
    if (!data.pagination?.hasMore) break;
    cursor = data.pagination.nextCursorId;
  }
  return out;
}

/** Fetches all restaurants/bars in SCB, stores unseen workplaces and flags them as new (first run = baseline). */
export async function runScbRestaurantSync(trigger: "manual" | "weekly") {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { count } = await db.from("scb_establishments").select("cfar_nr", { count: "exact", head: true });
  const baseline = !count;
  const { data: run, error: runErr } = await db
    .from("scb_sync_runs").insert({ trigger, baseline }).select("id").single();
  if (runErr) throw new Error(runErr.message);
  try {
    const rows: any[] = [];
    for (const code of Object.keys(SCB_SNI_CODES)) {
      // En bransch som läggs till senare sparas först som egen startlista, så befintliga ställen inte visas som nya.
      const { count: codeCount } = await db.from("scb_establishments").select("cfar_nr", { count: "exact", head: true }).eq("sni", code);
      const codeBaseline = baseline || !codeCount;
      const [aes, jes] = await Promise.all([
        paginate(`/arbetsstallen/naringsgren/${code}`, "arbetsstallen"),
        paginate(`/juridiskaenheter/naringsgren/${code}`, "jes"),
      ]);
      const names = new Map<string, string>();
      for (const je of jes) if (je?.peOrgNr && je?.namn) names.set(je.peOrgNr, String(je.namn).trim());
      for (const ae of aes as ScbAe[]) {
        const r = aeToRow(ae, names);
        if (r) rows.push({ ...r, is_baseline: codeBaseline, first_run_id: run.id });
      }
    }
    let newCount = 0;
    for (let i = 0; i < rows.length; i += 1000) {
      const { data, error } = await db
        .from("scb_establishments")
        .upsert(rows.slice(i, i + 1000), { onConflict: "cfar_nr", ignoreDuplicates: true })
        .select("cfar_nr,is_baseline");
      if (error) throw new Error(error.message);
      newCount += (data ?? []).filter((d: any) => !d.is_baseline).length;
    }
    await db.from("scb_sync_runs").update({
      status: "done", total_count: rows.length, new_count: baseline ? 0 : newCount, finished_at: new Date().toISOString(),
    }).eq("id", run.id);
    let google = 0;
    if (!baseline && newCount > 0) {
      try { google = await startGoogleLookup(run.id); }
      catch (e) { console.error("scb google lookup failed", e); await db.from("scb_sync_runs").update({ apify_status: "failed" }).eq("id", run.id); }
    }
    return { total: rows.length, newCount: baseline ? 0 : newCount, baseline, google };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db.from("scb_sync_runs").update({ status: "failed", error: msg, finished_at: new Date().toISOString() }).eq("id", run.id);
    throw e;
  }
}

/** Contact details and start date for one workplace (fetched on demand). */
export async function fetchScbDetails(cfarNr: number, peOrgNr: string | null) {
  const ae = await scbGet(`/arbetsstallen/${cfarNr}/full`);
  let companyName: string | null = null;
  if (peOrgNr) {
    try {
      const je = await scbGet(`/juridiskaenheter/${peOrgNr}`);
      companyName = (je?.namn ?? "").trim() || null;
    } catch { /* namn är valfritt */ }
  }
  const t = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  return {
    phone: t(ae?.tel),
    email: t(ae?.epost),
    start_date: t(ae?.startDat)?.slice(0, 10) ?? null,
    company_name: companyName,
  };
}

const LOOKUP_MAX = 100;
const ENRICH_BATCH = 40;
const ROW_FIELDS = "cfar_nr,pe_org_nr,name,company_name,street,city,email,ad_blocked,email_blocked,enriched_at,google_checked_at";

async function enrichRows(db: any, rows: any[]) {
  for (const r of rows) {
    if (r.enriched_at) continue;
    try {
      const d = await fetchScbDetails(r.cfar_nr, r.pe_org_nr);
      const patch: any = { ...d, company_name: d.company_name ?? r.company_name, enriched_at: new Date().toISOString(), email_source: d.email ? "scb" : null };
      await db.from("scb_establishments").update(patch).eq("cfar_nr", r.cfar_nr);
      if (isOldStart(d.start_date)) {
        await db.from("scb_establishments").update({ status: "ej_intressant" }).eq("cfar_nr", r.cfar_nr).eq("status", "ny");
        patch.status = "ej_intressant";
      }
      Object.assign(r, patch);
    } catch (e) { console.error("scb enrich failed", r.cfar_nr, e); }
  }
}

/** Hämtar SCB-kontaktuppgifter för nästa omgång nya ställen som saknar dem (i små omgångar för SCB:s anropsgräns). */
export async function enrichPendingNew(): Promise<{ enriched: number; remaining: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { data, error } = await db.from("scb_establishments").select(ROW_FIELDS)
    .eq("is_baseline", false).is("enriched_at", null).order("first_seen_at", { ascending: false }).limit(ENRICH_BATCH);
  if (error) throw new Error(error.message);
  await enrichRows(db, data ?? []);
  const { count } = await db.from("scb_establishments").select("cfar_nr", { count: "exact", head: true })
    .eq("is_baseline", false).is("enriched_at", null);
  return { enriched: data?.length ?? 0, remaining: count ?? 0 };
}

/**
 * Startar en Google Maps-sökning (Apify) för nya ställen som fortfarande saknar e-post och inte redan sökts.
 * Körningens id bär Apify-status; ställen i en pågående sökning tas inte med igen.
 */
export async function startGoogleLookup(runId: string, opts: { enrichRun?: boolean } = { enrichRun: true }): Promise<number> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  if (opts.enrichRun) {
    const { data: fresh, error } = await db.from("scb_establishments").select(ROW_FIELDS)
      .eq("first_run_id", runId).eq("is_baseline", false).is("enriched_at", null).limit(LOOKUP_MAX);
    if (error) throw new Error(error.message);
    await enrichRows(db, fresh ?? []);
  }
  const { data: active } = await db.from("scb_sync_runs").select("apify_terms").in("apify_status", ["running", "importing"]);
  const busy = new Set<number>();
  for (const a of active ?? []) for (const v of Object.values(a.apify_terms ?? {})) busy.add(Number(v));
  const { data: candidates, error: cErr } = await db.from("scb_establishments").select(ROW_FIELDS)
    .eq("is_baseline", false).is("email", null).is("google_checked_at", null).not("enriched_at", "is", null).is("dismissed_at", null)
    .order("first_seen_at", { ascending: false }).limit(LOOKUP_MAX * 3);
  if (cErr) throw new Error(cErr.message);
  const terms: Record<string, number> = {};
  for (const r of candidates ?? []) {
    if (Object.keys(terms).length >= LOOKUP_MAX) break;
    if (!busy.has(r.cfar_nr) && needsGoogleLookup(r)) terms[scbSearchTerm(r)] = r.cfar_nr;
  }
  const list = Object.keys(terms);
  if (!list.length) { await db.from("scb_sync_runs").update({ apify_status: "none" }).eq("id", runId); return 0; }
  const { startActorRun } = await import("@/lib/apify.server");
  const apifyRun = await startActorRun({
    searchStringsArray: list, locationQuery: "Sverige", maxCrawledPlacesPerSearch: 1,
    language: "sv", countryCode: "se", scrapeContacts: true, website: "allPlaces", maxReviews: 0, maxImages: 0,
  }, { maxItems: list.length, maxTotalChargeUsd: Math.min(2, Math.max(0.5, list.length * 0.01)) });
  await db.from("scb_sync_runs").update({ apify_run_id: apifyRun.id, apify_status: "running", apify_terms: terms, apify_found: null }).eq("id", runId);
  return list.length;
}

/** Importerar avslutade Google-sökningar; varje körning hämtas atomiskt av en enda anropare. */
export async function importFinishedGoogleLookups() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { getRun, getDatasetItems } = await import("@/lib/apify.server");
  const { data: pending } = await db.from("scb_sync_runs").select("id,apify_run_id,apify_terms").eq("apify_status", "running").limit(5);
  let found = 0;
  for (const p of pending ?? []) {
    const run = await getRun(p.apify_run_id);
    if (["READY", "RUNNING"].includes(run.status)) continue;
    const { data: claimed } = await db.from("scb_sync_runs").update({ apify_status: "importing" })
      .eq("id", p.id).eq("apify_status", "running").select("id");
    if (!claimed?.length) continue;
    let n = 0;
    try {
      const items = run.status === "SUCCEEDED" || run.defaultDatasetId ? await getDatasetItems<any>(run.defaultDatasetId, 500) : [];
      const terms = (p.apify_terms ?? {}) as Record<string, number>;
      const now = new Date().toISOString();
      // Google svarar ibland med ett annat ställe på samma adress; bara träffar med rätt namn får lämna uppgifter.
      const wanted = new Map<number, { name: string | null; company_name: string | null; city: string | null }>();
      const cfars = Object.values(terms).map(Number);
      for (let i = 0; i < cfars.length; i += 200) {
        const { data: rows, error: nameErr } = await db.from("scb_establishments").select("cfar_nr,name,company_name,city").in("cfar_nr", cfars.slice(i, i + 200));
        if (nameErr) throw new Error(nameErr.message);
        for (const r of rows ?? []) wanted.set(Number(r.cfar_nr), r);
      }
      for (const it of items) {
        const cfar = terms[it.searchString ?? ""];
        if (!cfar) continue;
        const lead = wanted.get(Number(cfar));
        if (!lead || !anyCompanyNameMatches([lead.name, lead.company_name], it.title, lead.city)) continue;
        const email = pickEmail(it.emails);
        const patch: Record<string, unknown> = { google_checked_at: now };
        if (it.website) patch.website = it.website;
        if (it.phone) patch.phone = it.phone;
        if (email) { patch.email = email; patch.email_source = "google"; n++; }
        await db.from("scb_establishments").update(patch).eq("cfar_nr", cfar).is("email", null);
      }
      // Sökta ställen utan träff markeras också, så de inte söks om varje vecka.
      const searched = Object.values(terms).map(Number);
      if (searched.length) await db.from("scb_establishments").update({ google_checked_at: now }).in("cfar_nr", searched).is("google_checked_at", null);
      await db.from("scb_sync_runs").update({ apify_status: run.status === "SUCCEEDED" ? "done" : "failed", apify_found: n }).eq("id", p.id);
    } catch (e) {
      console.error("scb google import failed", e);
      await db.from("scb_sync_runs").update({ apify_status: "failed" }).eq("id", p.id);
    }
    found += n;
  }
  return { found };
}


const BASELINE_BATCH = 80;
/**
 * Hämtar e-post och telefon för nästa omgång befintliga restauranger (SCB:s startlista). Körs av schemat tills alla är klara.
 * Spärrade och redan hanterade ställen hämtas aldrig. Ett ställe som SCB inte längre känner till markeras som klart, så att kön inte fastnar.
 */
export async function enrichBaselineBatch(limit = BASELINE_BATCH): Promise<{ fetched: number; withEmail: number; stopped: string | null }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { data, error } = await db.from("scb_establishments").select("cfar_nr")
    .eq("is_baseline", true).is("enriched_at", null).eq("status", "ny").is("dismissed_at", null).eq("ad_blocked", false).eq("email_blocked", false)
    .order("cfar_nr", { ascending: true }).limit(limit);
  if (error) throw new Error(error.message);
  const t = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const result = { fetched: 0, withEmail: 0, stopped: null as string | null };
  for (const r of data ?? []) {
    let patch: Record<string, unknown>;
    try {
      const ae = await scbGet(`/arbetsstallen/${r.cfar_nr}/full`);
      const found = t(ae?.epost)?.toLowerCase() ?? null;
      const email = found && isValidEmail(found) ? found : null;
      patch = { phone: t(ae?.tel), email, start_date: t(ae?.startDat)?.slice(0, 10) ?? null, email_source: email ? "scb" : null };
      if (email) result.withEmail++;
    } catch (e) {
      // Bara ett tydligt "finns inte" hoppas över; allt annat (anropsgräns, driftstopp) avbryter omgången och försöks igen.
      if (!(e instanceof ScbHttpError) || e.status < 400 || e.status >= 500 || e.status === 429) {
        result.stopped = e instanceof Error ? e.message : "Okänt fel";
        break;
      }
      patch = {};
    }
    const upd = await db.from("scb_establishments").update({ ...patch, enriched_at: new Date().toISOString() }).eq("cfar_nr", r.cfar_nr).is("enriched_at", null);
    if (upd.error) { result.stopped = upd.error.message; break; }
    result.fetched++;
  }
  return result;
}
