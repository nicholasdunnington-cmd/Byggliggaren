import { aeToRow, niceCase, type ScbAe } from "@/lib/scb-restaurants";
import { PM_ENRICH_BATCH, PM_SCB_CODES, type PmScbCode } from "@/lib/pm-leads";
import { paginate, scbGet } from "@/lib/scb.server";

/** Hämtar hela SCB-registret för valda branscher (utan reklamspärr) och lägger in ställen som inte redan finns. */
export async function importAllPmFromScb(codes: PmScbCode[]) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  let total = 0, added = 0;
  for (const code of codes) {
    const [aes, jes] = await Promise.all([
      paginate(`/arbetsstallen/naringsgren/${code}`, "arbetsstallen"),
      paginate(`/juridiskaenheter/naringsgren/${code}`, "jes"),
    ]);
    const names = new Map<string, string>();
    for (const je of jes) if (je?.peOrgNr && je?.namn) names.set(je.peOrgNr, String(je.namn).trim());
    const rows: any[] = [];
    for (const ae of aes as ScbAe[]) {
      const r = aeToRow(ae, names);
      if (!r || r.ad_blocked) continue;
      const name = niceCase(r.name) || niceCase(r.company_name);
      if (!name) continue;
      rows.push({
        cfar_nr: Number(r.cfar_nr), name, company_name: r.company_name && r.company_name !== r.name ? niceCase(r.company_name) : null,
        org_nr: r.pe_org_nr, sni: code, street: niceCase(r.street), post_nr: r.post_nr, city: niceCase(r.city), kommun: r.kommun, lan: r.lan,
        employees_class: r.employees_class ? Number(r.employees_class) || null : null,
        email_blocked: r.email_blocked, phone_blocked: r.phone_blocked, role: "konsultbolag", source: "scb",
      });
    }
    total += rows.length;
    for (let i = 0; i < rows.length; i += 1000) {
      const { data, error } = await db.from("pm_leads").upsert(rows.slice(i, i + 1000), { onConflict: "cfar_nr", ignoreDuplicates: true }).select("id");
      if (error) throw new Error(error.message);
      added += data?.length ?? 0;
    }
  }
  return { total, added };
}

/** Hämtar e-post/telefon från SCB för nästa omgång (största bolagen först), inom SCB:s anropsgräns. */
export async function enrichPmBatch() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { data, error } = await db.from("pm_leads").select("id,cfar_nr,email_blocked,phone_blocked")
    .is("enriched_at", null).not("cfar_nr", "is", null)
    .order("employees_class", { ascending: false, nullsFirst: false }).limit(PM_ENRICH_BATCH);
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
    } catch (e) { console.error("scb pm enrich failed", r.cfar_nr, e); continue; }
    await db.from("pm_leads").update(patch).eq("id", r.id).is("email", null);
  }
  const { count } = await db.from("pm_leads").select("id", { count: "exact", head: true }).is("enriched_at", null).not("cfar_nr", "is", null);
  return { enriched: data?.length ?? 0, withEmail, remaining: count ?? 0 };
}

