import { aeToRow, niceCase, type ScbAe } from "@/lib/scb-restaurants";
import { ACCOUNTING_GOOGLE_BATCH, accountingGoogleCostCap, accountingSearchTerm, needsAccountingGoogleLookup, pickAccountingEmail, isAccountingCompanySizeAllowed as isTradeCompanySizeAllowed, ACCOUNTING_ENRICH_BATCH as TRADE_ENRICH_BATCH, type AccountingScbCode as TradeScbCode } from "@/lib/accounting-leads";
import { paginate, scbGet } from "@/lib/scb.server";
import { companyNameMatches } from "@/lib/company-name-match";

/** Hämtar SCB-registret för valda branscher (utan reklamspärr, bolag med 1–99 anställda) och lägger in ställen som inte redan finns. */
export async function importAccountingFromScb(codes: TradeScbCode[]) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  let total = 0, added = 0, skipped = 0;
  for (const code of codes) {
    const [aes, jes] = await Promise.all([
      paginate(`/arbetsstallen/naringsgren/${code}`, "arbetsstallen"),
      paginate(`/juridiskaenheter/naringsgren/${code}`, "jes"),
    ]);
    const names = new Map<string, string>();
    const sizes = new Map<string, string>();
    for (const je of jes) {
      if (je?.peOrgNr && je?.namn) names.set(je.peOrgNr, String(je.namn).trim());
      if (je?.peOrgNr && je?.anstKl != null) sizes.set(je.peOrgNr, String(je.anstKl));
    }
    const rows: any[] = [];
    for (const ae of aes as ScbAe[]) {
      const r = aeToRow(ae, names);
      if (!r || r.ad_blocked) continue;
      // Bolagets storlek; okänd storlek, enmansbolag och större bolag tas inte med.
      if (!isTradeCompanySizeAllowed(sizes.get(ae.peOrgNr ?? "") ?? null)) { skipped++; continue; }
      const name = niceCase(r.company_name) || niceCase(r.name);
      if (!name) continue;
      rows.push({
        cfar_nr: Number(r.cfar_nr), name, company_name: r.name && r.name !== r.company_name ? niceCase(r.name) : null,
        org_nr: r.pe_org_nr, sni: code, street: niceCase(r.street), post_nr: r.post_nr, city: niceCase(r.city), kommun: r.kommun, lan: r.lan,
        employees_class: Number(sizes.get(ae.peOrgNr ?? "")) || null,
        email_blocked: r.email_blocked, phone_blocked: r.phone_blocked,
      });
    }
    total += rows.length;
    for (let i = 0; i < rows.length; i += 1000) {
      const { data, error } = await db.from("accounting_leads").upsert(rows.slice(i, i + 1000), { onConflict: "cfar_nr", ignoreDuplicates: true }).select("id");
      if (error) throw new Error(error.message);
      added += data?.length ?? 0;
    }
  }
  return { total, added, skipped };
}

/** Hämtar e-post/telefon från SCB för nästa omgång (största bolagen först), inom SCB:s anropsgräns. */
export async function enrichAccountingBatch() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { data, error } = await db.from("accounting_leads").select("id,cfar_nr,email,phone,email_blocked,phone_blocked")
    .is("enriched_at", null).not("cfar_nr", "is", null)
    .order("employees_class", { ascending: false, nullsFirst: false }).limit(TRADE_ENRICH_BATCH);
  if (error) throw new Error(error.message);
  const t = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  let withEmail = 0;
  for (const r of data ?? []) {
    const patch: Record<string, unknown> = { enriched_at: new Date().toISOString() };
    try {
      const f = await scbGet(`/arbetsstallen/${r.cfar_nr}/full`);
      const email = r.email_blocked ? null : t(f?.epost);
      // E-post som redan hittats (t.ex. via Google) skrivs inte över.
      if (email && !r.email) { patch.email = email; patch.email_source = "scb"; withEmail++; }
      if (!r.phone_blocked && !r.phone && t(f?.tel)) patch.phone = t(f?.tel);
    } catch (e) { console.error("scb accounting enrich failed", r.cfar_nr, e); continue; }
    await db.from("accounting_leads").update(patch).eq("id", r.id);
  }
  const { count } = await db.from("accounting_leads").select("id", { count: "exact", head: true }).is("enriched_at", null).not("cfar_nr", "is", null);
  return { enriched: data?.length ?? 0, withEmail, remaining: count ?? 0 };
}


/** Startar en Google-sökning (Apify, Google Maps med kontaktskrapning) för nästa omgång byråer utan e-post. */
export async function startAccountingGoogleLookup(filters: { lan?: string; sni?: string }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { data: active } = await db.from("accounting_google_runs").select("id").in("status", ["running", "importing"]).limit(1);
  if (active?.length) return { started: 0, alreadyRunning: true };
  let q = db.from("accounting_leads").select("id,name,street,city,email,email_blocked,google_checked_at")
    .is("email", null).is("google_checked_at", null).eq("email_blocked", false).is("dismissed_at", null);
  if (filters.lan) q = q.eq("lan", filters.lan);
  if (filters.sni) q = q.eq("sni", filters.sni);
  const { data: candidates, error } = await q.order("employees_class", { ascending: false, nullsFirst: false }).limit(ACCOUNTING_GOOGLE_BATCH * 2);
  if (error) throw new Error(error.message);
  const terms: Record<string, string> = {};
  for (const r of candidates ?? []) {
    if (Object.keys(terms).length >= ACCOUNTING_GOOGLE_BATCH) break;
    if (!needsAccountingGoogleLookup(r)) continue;
    const term = accountingSearchTerm(r);
    if (!terms[term]) terms[term] = r.id;
  }
  const list = Object.keys(terms);
  if (!list.length) return { started: 0, alreadyRunning: false };
  const { startActorRun } = await import("@/lib/apify.server");
  const run = await startActorRun({
    searchStringsArray: list, locationQuery: "Sverige", maxCrawledPlacesPerSearch: 1,
    language: "sv", countryCode: "se", scrapeContacts: true, website: "allPlaces", maxReviews: 0, maxImages: 0,
  }, { maxItems: list.length, maxTotalChargeUsd: accountingGoogleCostCap(list.length) });
  const { error: insErr } = await db.from("accounting_google_runs").insert({ apify_run_id: run.id, terms, searched: list.length });
  if (insErr) throw new Error(insErr.message);
  return { started: list.length, alreadyRunning: false };
}

/** Importerar avslutade Google-sökningar; varje körning hämtas atomiskt av en enda anropare. */
export async function importAccountingGoogleLookups() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { getRun, getDatasetItems } = await import("@/lib/apify.server");
  const { data: pending } = await db.from("accounting_google_runs").select("id,apify_run_id,terms").eq("status", "running").limit(5);
  let found = 0, running = 0;
  for (const p of pending ?? []) {
    const run = await getRun(p.apify_run_id);
    if (["READY", "RUNNING"].includes(run.status)) { running++; continue; }
    const { data: claimed } = await db.from("accounting_google_runs").update({ status: "importing" }).eq("id", p.id).eq("status", "running").select("id");
    if (!claimed?.length) continue;
    let n = 0;
    try {
      const items = run.defaultDatasetId ? await getDatasetItems<any>(run.defaultDatasetId, 500) : [];
      const terms = (p.terms ?? {}) as Record<string, string>;
      const now = new Date().toISOString();
      // Google svarar ibland med en annan byrå på samma adress; bara träffar med rätt namn får lämna uppgifter.
      const wanted = new Map<string, { name: string | null; city: string | null }>();
      const ids = Object.values(terms);
      for (let i = 0; i < ids.length; i += 200) {
        const { data: rows, error: nameErr } = await db.from("accounting_leads").select("id,name,city").in("id", ids.slice(i, i + 200));
        if (nameErr) throw new Error(nameErr.message);
        for (const r of rows ?? []) wanted.set(r.id, r);
      }
      for (const it of items) {
        const id = terms[it.searchString ?? ""];
        if (!id || it.permanentlyClosed) continue;
        const lead = wanted.get(id);
        if (!lead || !companyNameMatches(lead.name, it.title, lead.city)) continue;
        const email = pickAccountingEmail(it.emails);
        const patch: Record<string, unknown> = { google_checked_at: now };
        if (it.website) patch.website = it.website;
        if (email) { patch.email = email; patch.email_source = "google"; n++; }
        await db.from("accounting_leads").update(patch).eq("id", id).is("email", null);
        if (it.phone) await db.from("accounting_leads").update({ phone: it.phone }).eq("id", id).is("phone", null).eq("phone_blocked", false);
      }
      // Sökta byråer utan träff markeras också, så de inte söks igen.
      const searched = Object.values(terms);
      for (let i = 0; i < searched.length; i += 200) {
        await db.from("accounting_leads").update({ google_checked_at: now }).in("id", searched.slice(i, i + 200)).is("google_checked_at", null);
      }
      await db.from("accounting_google_runs").update({ status: run.status === "SUCCEEDED" ? "done" : "failed", found: n, finished_at: now }).eq("id", p.id);
    } catch (e) {
      console.error("accounting google import failed", e);
      await db.from("accounting_google_runs").update({ status: "failed", finished_at: new Date().toISOString() }).eq("id", p.id);
    }
    found += n;
  }
  return { found, running };
}
