import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getDatasetItems, getRun, startActorRun } from "@/lib/apify.server";
import {
  buildApifyInput,
  leadRunMaxItems,
  leadSearchChargeCapUsd,
  LEAD_LIMITS,
  LEAD_STATUSES,
  normalizeLeadSearch,
  placeToLead,
  type ApifyPlace,
  type LeadSearchInput,
  type LeadStatus,
} from "@/lib/restaurant-leads";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden");
}

const RUN_FIELDS =
  "id,apify_run_id,status,search_terms,location,max_per_search,max_reviews,with_email,found_count,imported_count,new_count,cost_usd,error,started_at,finished_at";
const LEAD_FIELDS =
  "id,place_id,name,category,address,city,phone,website,email,emails,reviews_count,rating,maps_url,search_term,status,contacted_at,first_seen_at";

export const listRestaurantLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const [runs, leads] = await Promise.all([
      supabase.from("lead_search_runs").select(RUN_FIELDS).order("started_at", { ascending: false }).limit(10),
      supabase.from("restaurant_leads").select(LEAD_FIELDS).is("dismissed_at", null).order("first_seen_at", { ascending: false }).order("id").limit(1000),
    ]);
    if (runs.error) throw new Error(runs.error.message);
    if (leads.error) throw new Error(leads.error.message);
    return { runs: runs.data ?? [], leads: leads.data ?? [] };
  });

export const startRestaurantLeadSearch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: LeadSearchInput) => normalizeLeadSearch(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { data: running } = await supabase
      .from("lead_search_runs")
      .select("id")
      .in("status", ["READY", "RUNNING", "IMPORTING"])
      .gte("started_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
      .limit(1);
    if (running?.length) throw new Error("En sökning pågår redan. Vänta tills den är klar.");

    const run = await startActorRun(buildApifyInput(data), {
      maxItems: leadRunMaxItems(data),
      maxTotalChargeUsd: leadSearchChargeCapUsd(data),
    });
    const { data: row, error } = await supabase
      .from("lead_search_runs")
      .insert({
        apify_run_id: run.id,
        dataset_id: run.defaultDatasetId,
        status: run.status,
        search_terms: data.searchTerms,
        location: data.location,
        max_per_search: data.maxPerSearch,
        max_reviews: data.maxReviews,
        with_email: data.withEmail,
        started_by: userId,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

/** Kollar en körning hos Apify och sparar träffarna när den är klar. Säker att anropa flera gånger. */
export const refreshRestaurantLeadSearch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string }) => {
    if (!data?.id || typeof data.id !== "string") throw new Error("Saknar körning");
    return { id: data.id };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { data: row, error } = await supabase.from("lead_search_runs").select("*").eq("id", data.id).single();
    if (error || !row) throw new Error("Körningen hittades inte.");
    if (!["READY", "RUNNING"].includes(row.status)) return { status: row.status };

    const run = await getRun(row.apify_run_id);
    const cost = typeof run.usageTotalUsd === "number" ? run.usageTotalUsd : null;
    if (run.status === "READY" || run.status === "RUNNING") {
      await supabase.from("lead_search_runs").update({ status: run.status, cost_usd: cost }).eq("id", row.id);
      return { status: run.status };
    }
    if (run.status !== "SUCCEEDED") {
      await supabase
        .from("lead_search_runs")
        .update({ status: run.status, cost_usd: cost, error: run.statusMessage ?? null, finished_at: new Date().toISOString() })
        .eq("id", row.id)
        .in("status", ["READY", "RUNNING"]);
      return { status: run.status };
    }

    // Lås körningen så att två samtidiga kontroller inte sparar samma träffar.
    const { data: claimed } = await supabase
      .from("lead_search_runs")
      .update({ status: "IMPORTING", cost_usd: cost })
      .eq("id", row.id)
      .in("status", ["READY", "RUNNING"])
      .select("id");
    if (!claimed?.length) return { status: "IMPORTING" };

    try {
      const items = await getDatasetItems<ApifyPlace>(run.defaultDatasetId || row.dataset_id || "");
      const byPlace = new Map<string, NonNullable<ReturnType<typeof placeToLead>>>();
      for (const item of items) {
        const lead = placeToLead(item, Math.min(row.max_reviews, LEAD_LIMITS.maxReviews));
        if (lead && !byPlace.has(lead.place_id)) byPlace.set(lead.place_id, lead);
      }
      const leads = [...byPlace.values()];
      let newCount = 0;
      if (leads.length) {
        const { data: existing } = await supabase
          .from("restaurant_leads")
          .select("place_id")
          .in("place_id", leads.map((l) => l.place_id));
        const known = new Set((existing ?? []).map((e) => e.place_id));
        newCount = leads.filter((l) => !known.has(l.place_id)).length;
        // Status och kontaktdatum skickas aldrig med, så tidigare val behålls.
        const now = new Date().toISOString();
        const { error: upsertError } = await supabase
          .from("restaurant_leads")
          .upsert(leads.map((l) => ({ ...l, last_run_id: row.id, updated_at: now })), { onConflict: "place_id" });
        if (upsertError) throw new Error(upsertError.message);
      }
      await supabase
        .from("lead_search_runs")
        .update({ status: "SUCCEEDED", found_count: items.length, imported_count: leads.length, new_count: newCount, finished_at: new Date().toISOString() })
        .eq("id", row.id);
      return { status: "SUCCEEDED", imported: leads.length, new: newCount };
    } catch (e: any) {
      await supabase
        .from("lead_search_runs")
        .update({ status: "RUNNING", error: String(e?.message ?? e).slice(0, 500) })
        .eq("id", row.id);
      throw e;
    }
  });

export const setRestaurantLeadStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string; status: LeadStatus }) => {
    if (!data?.id) throw new Error("Saknar lead");
    if (!LEAD_STATUSES.includes(data.status)) throw new Error("Ogiltig status");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const update: { status: LeadStatus; updated_at: string; contacted_at?: string } = { status: data.status, updated_at: new Date().toISOString() };
    if (data.status === "kontaktad") update.contacted_at = update.updated_at;
    const { error } = await supabase.from("restaurant_leads").update(update).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
