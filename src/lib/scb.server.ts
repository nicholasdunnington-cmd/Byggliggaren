import { aeToRow, SCB_SNI_CODES, type ScbAe } from "@/lib/scb-restaurants";

const BASE = "https://apiafr.scb.se/v1";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function scbGet(path: string): Promise<any> {
  const key = process.env["SCB_AFR_API_KEY"];
  if (!key) throw new Error("SCB-nyckel saknas");
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`${BASE}${path}`, { headers: { "X-API-Key": key, Accept: "application/json" } });
    if (res.status === 429 || res.status === 503) {
      await sleep((Number(res.headers.get("retry-after")) || 2) * 1000);
      continue;
    }
    if (!res.ok) throw new Error(`SCB svarade ${res.status} för ${path.split("?")[0]}`);
    await sleep(250); // max 5 anrop/sekund
    return res.json();
  }
  throw new Error("SCB begränsar anropen just nu, försök igen senare");
}

async function paginate(path: string, listKey: string): Promise<any[]> {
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
      const [aes, jes] = await Promise.all([
        paginate(`/arbetsstallen/naringsgren/${code}`, "arbetsstallen"),
        paginate(`/juridiskaenheter/naringsgren/${code}`, "jes"),
      ]);
      const names = new Map<string, string>();
      for (const je of jes) if (je?.peOrgNr && je?.namn) names.set(je.peOrgNr, String(je.namn).trim());
      for (const ae of aes as ScbAe[]) {
        const r = aeToRow(ae, names);
        if (r) rows.push({ ...r, is_baseline: baseline, first_run_id: run.id });
      }
    }
    let newCount = 0;
    for (let i = 0; i < rows.length; i += 1000) {
      const { data, error } = await db
        .from("scb_establishments")
        .upsert(rows.slice(i, i + 1000), { onConflict: "cfar_nr", ignoreDuplicates: true })
        .select("cfar_nr");
      if (error) throw new Error(error.message);
      newCount += data?.length ?? 0;
    }
    await db.from("scb_sync_runs").update({
      status: "done", total_count: rows.length, new_count: baseline ? 0 : newCount, finished_at: new Date().toISOString(),
    }).eq("id", run.id);
    return { total: rows.length, newCount: baseline ? 0 : newCount, baseline };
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
