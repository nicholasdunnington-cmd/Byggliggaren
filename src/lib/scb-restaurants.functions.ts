import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { applyExistingListFilter, EXISTING_PAGE_SIZE, EXISTING_VIEWS, isOldStart, isValidEmail, SCB_STATUSES, type ExistingView, type ScbStatus } from "@/lib/scb-restaurants";
import { leadSearchFilter } from "@/lib/lead-followups";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden");
}

const FIELDS =
  "cfar_nr,pe_org_nr,name,company_name,sni,street,post_nr,city,kommun,employees_class,ad_blocked,phone_blocked,email_blocked,phone,email,start_date,enriched_at,status,first_seen_at,email_source,website,google_checked_at,contacted_at,followup_sent_at,invite_token,invite_opened_at,registered_at,signup_started_at,signed_in_at,help_sent_at";

export const listScbNew = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const [runs, rows, total] = await Promise.all([
      supabase.from("scb_sync_runs").select("id,status,trigger,total_count,new_count,baseline,error,started_at,finished_at,apify_status,apify_found").order("started_at", { ascending: false }).limit(10),
      supabase.from("scb_establishments").select(FIELDS).eq("is_baseline", false).is("dismissed_at", null).order("first_seen_at", { ascending: false }).order("cfar_nr").limit(1000),
      supabase.from("scb_establishments").select("cfar_nr", { count: "exact", head: true }),
    ]);
    if (runs.error) throw new Error(runs.error.message);
    if (rows.error) throw new Error(rows.error.message);
    return { runs: runs.data ?? [], rows: rows.data ?? [], total: total.count ?? 0 };
  });

export const runScbSyncNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { runScbRestaurantSync } = await import("@/lib/scb.server");
    return runScbRestaurantSync("manual");
  });

export const enrichScbRow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { cfarNr: number }) => ({ cfarNr: Number(d.cfarNr) }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { data: row, error } = await supabase.from("scb_establishments").select("cfar_nr,pe_org_nr,company_name").eq("cfar_nr", data.cfarNr).single();
    if (error) throw new Error(error.message);
    const { fetchScbDetails } = await import("@/lib/scb.server");
    const d = await fetchScbDetails(row.cfar_nr, row.pe_org_nr);
    const patch = { ...d, company_name: d.company_name ?? row.company_name, enriched_at: new Date().toISOString(), ...(d.email ? { email_source: "scb" } : {}) };
    const upd = await supabase.from("scb_establishments").update(patch).eq("cfar_nr", data.cfarNr);
    if (upd.error) throw new Error(upd.error.message);
    if (isOldStart(d.start_date)) await supabase.from("scb_establishments").update({ status: "ej_intressant" }).eq("cfar_nr", data.cfarNr).eq("status", "ny");
    return patch;
  });

export const setScbStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { cfarNr: number; status: ScbStatus }) => {
    if (!SCB_STATUSES.includes(d.status)) throw new Error("Ogiltig status");
    return { cfarNr: Number(d.cfarNr), status: d.status };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { error } = await supabase.from("scb_establishments").update({ status: data.status }).eq("cfar_nr", data.cfarNr);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const refreshScbGoogle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { importFinishedGoogleLookups } = await import("@/lib/scb.server");
    return importFinishedGoogleLookups();
  });

export const saveScbEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { cfarNr: number; email: string }) => {
    const email = String(d.email ?? "").trim().toLowerCase();
    if (!isValidEmail(email)) throw new Error("Ogiltig e-postadress");
    return { cfarNr: Number(d.cfarNr), email };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { error } = await supabase.from("scb_establishments").update({ email: data.email, email_source: "manuell" }).eq("cfar_nr", data.cfarNr);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const markScbMailed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { cfarNr: number; kind: "welcome" | "followup" | "help" }) => ({ cfarNr: Number(d.cfarNr), kind: d.kind === "followup" ? "followup" as const : d.kind === "help" ? "help" as const : "welcome" as const }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const now = new Date().toISOString();
    const patch = data.kind === "help" ? { help_sent_at: now } : data.kind === "followup" ? { followup_sent_at: now } : { contacted_at: now, status: "kontaktad" };
    const { error } = await supabase.from("scb_establishments").update(patch).eq("cfar_nr", data.cfarNr);
    if (error) throw new Error(error.message);
    return patch;
  });

/** Admin: hämtar SCB-uppgifter i omgångar för alla nya ställen, startar sedan Google-sökning för dem utan e-post. */
export const lookupScbContacts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { enrichPendingNew, startGoogleLookup } = await import("@/lib/scb.server");
    const e = await enrichPendingNew();
    if (e.remaining > 0) return { ...e, google: null as number | null, alreadyRunning: false };
    const { data: latest } = await supabase.from("scb_sync_runs").select("id,apify_status").order("started_at", { ascending: false }).limit(1).maybeSingle();
    if (!latest) throw new Error("Ingen SCB-hämtning finns ännu");
    if (["running", "importing"].includes(latest.apify_status)) return { ...e, google: null, alreadyRunning: true };
    const google = await startGoogleLookup(latest.id, { enrichRun: false });
    return { ...e, google, alreadyRunning: false };
  });

/** Läget för listan med befintliga restauranger: hur många som finns, är hämtade och går att mejla, samt om hämtningen pågår. */
export const getScbExistingStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const base = () => supabase.from("scb_establishments").select("cfar_nr", { count: "exact", head: true }).eq("is_baseline", true);
    const [total, todo, withEmail, ready, contacted, running] = await Promise.all([
      base(),
      base().is("enriched_at", null).eq("status", "ny").is("dismissed_at", null).eq("ad_blocked", false).eq("email_blocked", false),
      base().not("email", "is", null),
      base().not("email", "is", null).eq("status", "ny").is("contacted_at", null).is("dismissed_at", null).eq("ad_blocked", false).eq("email_blocked", false),
      base().not("contacted_at", "is", null),
      supabase.rpc("scb_contacts_running"),
    ]);
    for (const r of [total, todo, withEmail, ready, contacted, running]) if (r.error) throw new Error(r.error.message);
    return {
      total: total.count ?? 0, todo: todo.count ?? 0, withEmail: withEmail.count ?? 0, ready: ready.count ?? 0, contacted: contacted.count ?? 0,
      running: running.data === true,
    };
  });

/** Slår på eller av bakgrundshämtningen av kontaktuppgifter; databasen kontrollerar själv att anroparen är superadmin. */
export const setScbExistingFetch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { on: boolean }) => ({ on: d?.on === true }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    const { error } = await supabase.rpc("scb_contacts_set", { _on: data.on });
    if (error) throw new Error(error.message);
    return { running: data.on };
  });

/** En sida ur listan över befintliga restauranger som mejlas för hand; sökning och urval görs i databasen eftersom listan är stor. */
export const listScbExisting = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { view: ExistingView; q?: string; page?: number }) => ({
    view: EXISTING_VIEWS.includes(d?.view) ? d.view : ("ej_mejlade" as ExistingView),
    q: String(d?.q ?? "").slice(0, 80),
    page: Math.min(2000, Math.max(0, Math.floor(Number(d?.page) || 0))),
  }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await assertAdmin(supabase, userId);
    let query = applyExistingListFilter(supabase.from("scb_establishments").select(FIELDS, { count: "exact" }), data.view);
    const search = leadSearchFilter("restaurang_befintlig", data.q);
    if (search) query = query.or(search);
    query = data.view === "ej_mejlade" ? query.order("cfar_nr") : query.order("contacted_at", { ascending: false }).order("cfar_nr");
    const from = data.page * EXISTING_PAGE_SIZE;
    const { data: rows, count, error } = await query.range(from, from + EXISTING_PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    return { rows: rows ?? [], total: count ?? 0, page: data.page, pageSize: EXISTING_PAGE_SIZE };
  });
