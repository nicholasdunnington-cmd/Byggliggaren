import { aeToRow, niceCase, type ScbAe } from "@/lib/scb-restaurants";
import { isTradeCompanySizeAllowed, TRADE_ENRICH_BATCH, type TradeScbCode } from "@/lib/trade-leads";
import { isCraftCompanySizeAllowed, type CraftScbCode } from "@/lib/craft-leads";
import { isPrivatePersonOrgNr } from "@/lib/sender-identity";
import { paginate, scbGet } from "@/lib/scb.server";

type ScbList = { table: "trade_leads" | "craft_leads"; sizeAllowed: (cls: string | null) => boolean; skipPrivate: boolean; largestFirst: boolean };
const TRADE: ScbList = { table: "trade_leads", sizeAllowed: isTradeCompanySizeAllowed, skipPrivate: false, largestFirst: true };
/** Enskilda firmor tas aldrig med i hantverkarlistan: obeställd e-postreklam till fysiska personer kräver samtycke. */
const CRAFT: ScbList = { table: "craft_leads", sizeAllowed: isCraftCompanySizeAllowed, skipPrivate: true, largestFirst: false };

/** Hämtar SCB-registret för valda branscher (utan reklamspärr, bolag med 1–49 anställda) och lägger in ställen som inte redan finns. */
export const importTradeFromScb = (codes: TradeScbCode[]) => importScbList(TRADE, codes);
export const enrichTradeBatch = () => enrichScbList(TRADE);
/** Entreprenadkolls lista: aktiebolag och andra juridiska personer med 1–4 anställda i hantverksbranscherna. */
export const importCraftFromScb = (codes: CraftScbCode[]) => importScbList(CRAFT, codes);
export const enrichCraftBatch = () => enrichScbList(CRAFT);

async function importScbList(list: ScbList, codes: string[]) {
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
      if (!list.sizeAllowed(sizes.get(ae.peOrgNr ?? "") ?? null)) { skipped++; continue; }
      if (list.skipPrivate && isPrivatePersonOrgNr(ae.peOrgNr)) { skipped++; continue; }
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
      const { data, error } = await db.from(list.table).upsert(rows.slice(i, i + 1000), { onConflict: "cfar_nr", ignoreDuplicates: true }).select("id");
      if (error) throw new Error(error.message);
      added += data?.length ?? 0;
    }
  }
  return { total, added, skipped };
}

/** Hämtar e-post/telefon från SCB för nästa omgång (största bolagen först), inom SCB:s anropsgräns. */
async function enrichScbList(list: ScbList) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const pending = db.from(list.table).select("id,cfar_nr,email_blocked,phone_blocked").is("enriched_at", null).not("cfar_nr", "is", null);
  const { data, error } = await (list.largestFirst ? pending.order("employees_class", { ascending: false, nullsFirst: false }) : pending.order("created_at", { ascending: true }).order("id", { ascending: true }))
    .limit(TRADE_ENRICH_BATCH);
  if (error) throw new Error(error.message);
  const t = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  let withEmail = 0;
  for (const r of data ?? []) {
    const patch: Record<string, unknown> = { enriched_at: new Date().toISOString() };
    try {
      const f = await scbGet(`/arbetsstallen/${r.cfar_nr}/full`);
      const email = r.email_blocked ? null : t(f?.epost);
      if (email) { patch.email = email; withEmail++; }
      if (!r.phone_blocked && t(f?.tel)) patch.phone = t(f?.tel);
    } catch (e) { console.error("scb trade enrich failed", r.cfar_nr, e); continue; }
    await db.from(list.table).update(patch).eq("id", r.id).is("email", null);
  }
  const { count } = await db.from(list.table).select("id", { count: "exact", head: true }).is("enriched_at", null).not("cfar_nr", "is", null);
  return { enriched: data?.length ?? 0, withEmail, remaining: count ?? 0 };
}
