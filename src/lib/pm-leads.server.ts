import { aeToRow, niceCase, type ScbAe } from "@/lib/scb-restaurants";
import { PM_SCB_SNI } from "@/lib/pm-leads";
import { paginate, scbGet } from "@/lib/scb.server";

/** Hämtar de nyaste tekniska byggkonsulterna (SNI 71121) som har e-post i SCB. */
export async function syncPmFromScb(limit = 50) {
  const aes = (await paginate(`/arbetsstallen/naringsgren/${PM_SCB_SNI}`, "arbetsstallen")) as ScbAe[];
  const base = aes.map((a) => aeToRow(a, new Map())).filter((r): r is NonNullable<typeof r> => !!r && !r.ad_blocked && !r.email_blocked)
    .sort((a, b) => Number(b.cfar_nr) - Number(a.cfar_nr)).slice(0, 150);
  const t = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const rows: any[] = [];
  for (const r of base) {
    if (rows.length >= limit) break;
    try {
      const f = await scbGet(`/arbetsstallen/${r.cfar_nr}/full`);
      const email = t(f?.epost);
      if (!email) continue;
      rows.push({ cfar_nr: Number(r.cfar_nr), name: niceCase(r.name) || "Okänt", org_nr: r.pe_org_nr, email,
        phone: r.phone_blocked ? null : t(f?.tel), city: niceCase(r.city), role: "byggledare", source: "scb" });
    } catch (e) { console.error("scb pm details failed", r.cfar_nr, e); }
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).from("pm_leads").upsert(rows, { onConflict: "cfar_nr", ignoreDuplicates: true }).select("id");
  if (error) throw new Error(error.message);
  return { scanned: aes.length, saved: rows.length, added: data?.length ?? 0 };
}
