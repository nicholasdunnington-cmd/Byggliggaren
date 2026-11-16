import { aeToRow, type ScbAe } from "@/lib/scb-restaurants";
import { sortNewestWorkshops, WORKSHOP_NEWEST_LIMIT, WORKSHOP_SNI_CODES } from "@/lib/scb-workshops";
import { paginate, scbGet } from "@/lib/scb.server";

const CANDIDATES = 80;

/** Hämtar aktiva verkstäder från SCB, väljer de senast tillkomna och sparar de 50 nyaste med kontaktuppgifter. */
export async function syncNewestWorkshops() {
  const rows: any[] = [];
  for (const code of Object.keys(WORKSHOP_SNI_CODES)) {
    const aes = await paginate(`/arbetsstallen/naringsgren/${code}`, "arbetsstallen");
    for (const ae of aes as ScbAe[]) {
      const r = aeToRow(ae, new Map());
      if (r && !r.ad_blocked) rows.push(r);
    }
  }
  rows.sort((a, b) => b.cfar_nr - a.cfar_nr);
  const picked = rows.slice(0, CANDIDATES);
  const t = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  for (const r of picked) {
    try {
      const ae = await scbGet(`/arbetsstallen/${r.cfar_nr}/full`);
      r.phone = t(ae?.tel);
      r.email = t(ae?.epost);
      r.start_date = t(ae?.startDat)?.slice(0, 10) ?? null;
    } catch (e) { console.error("scb workshop details failed", r.cfar_nr, e); r.start_date = null; }
  }
  const newest = sortNewestWorkshops(picked).slice(0, WORKSHOP_NEWEST_LIMIT);
  for (const r of newest) {
    if (!r.pe_org_nr) continue;
    try { r.company_name = t((await scbGet(`/juridiskaenheter/${r.pe_org_nr}`))?.namn); } catch { /* valfritt */ }
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).from("scb_workshops")
    .upsert(newest, { onConflict: "cfar_nr", ignoreDuplicates: true }).select("cfar_nr");
  if (error) throw new Error(error.message);
  return { scanned: rows.length, saved: newest.length, added: data?.length ?? 0 };
}
