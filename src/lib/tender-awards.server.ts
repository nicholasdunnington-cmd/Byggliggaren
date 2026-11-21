import { cleanTenderTitle, tenderSkipReason, TENDER_LOOKBACK_DAYS } from "@/lib/tender-awards";

const TED = "https://api.ted.europa.eu/v3/notices/search";
const FIELDS = ["publication-number", "notice-title", "winner-name", "organisation-name-tenderer", "organisation-identifier-tenderer",
  "organisation-email-tenderer", "result-value-notice", "total-value", "buyer-name", "description-proc", "place-of-performance-city-proc", "publication-date",
  "main-classification-proc", "contract-nature-main-proc"];

const sv = (v: any): string[] => {
  if (!v) return [];
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") return [v];
  const arr = v.swe ?? v.eng ?? Object.values(v)[0];
  return Array.isArray(arr) ? arr.map(String) : arr ? [String(arr)] : [];
};
const list = (v: any): string[] => (v == null ? [] : Array.isArray(v) ? v.map(String) : [String(v)]);
const num = (v: any) => { const n = Number(Array.isArray(v) ? v[0] : v); return Number.isFinite(n) && n > 0 ? n : null; };
const ymd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");

/** Hämtar svenska tilldelade byggkontrakt (CPV 45) från TED och lägger in vinnare som inte redan finns. */
export async function syncTenderAwards(days = TENDER_LOOKBACK_DAYS) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const since = ymd(new Date(Date.now() - days * 86400_000));
  const query = `notice-type IN (can-standard) AND buyer-country=SWE AND classification-cpv=45000000 AND publication-date>=${since}`;
  const rows: any[] = [];
  const excluded: string[] = [];
  let notices = 0, skipped = 0, notBuild = 0;
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(TED, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, fields: FIELDS, limit: 100, page }) });
    if (!res.ok) throw new Error(`TED svarade ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const notes: any[] = (await res.json())?.notices ?? [];
    for (const n of notes) {
      notices++;
      const rawTitle = sv(n["notice-title"])[0] ?? "";
      const desc = sv(n["description-proc"]).join(" ");
      const value = num(n["result-value-notice"]) ?? num(n["total-value"]);
      const pub = String(n["publication-number"]);
      const reason = tenderSkipReason({
        value, texts: [rawTitle, desc], title: cleanTenderTitle(rawTitle),
        nature: list(n["contract-nature-main-proc"]), mainCpv: list(n["main-classification-proc"]),
      });
      if (reason) { skipped++; if (reason === "ej_bygg") notBuild++; excluded.push(pub); continue; }
      const winners = sv(n["winner-name"]);
      const names = sv(n["organisation-name-tenderer"]);
      const ids: string[] = n["organisation-identifier-tenderer"] ?? [];
      const emails: string[] = n["organisation-email-tenderer"] ?? [];
      for (const w of new Set(winners)) {
        const i = names.indexOf(w);
        const org = i >= 0 && ids[i] ? String(ids[i]).replace(/\D/g, "") : null;
        rows.push({
          award_key: `${pub}:${org || w.toLowerCase()}`, publication_number: pub,
          notice_url: `https://ted.europa.eu/sv/notice/-/detail/${pub}`,
          title: cleanTenderTitle(rawTitle) || "Byggentreprenad", buyer: sv(n["buyer-name"])[0] ?? null,
          city: sv(n["place-of-performance-city-proc"])[0] ?? null, value_sek: value,
          published_on: String(n["publication-date"] ?? "").slice(0, 10) || null,
          name: w.trim(), org_nr: org && org.length === 10 ? org : null, email: i >= 0 ? emails[i] ?? null : null,
        });
      }
    }
    if (notes.length < 100) break;
  }
  let added = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const { data, error } = await db.from("tender_awards").upsert(rows.slice(i, i + 500), { onConflict: "award_key", ignoreDuplicates: true }).select("id");
    if (error) throw new Error(error.message);
    added += data?.length ?? 0;
  }
  // Tidigare inlästa rader som nu sorteras bort (t.ex. konsultuppdrag) tas bort – men bara om ingen har rört dem.
  let removed = 0;
  for (let i = 0; i < excluded.length; i += 200) {
    const { data, error } = await db.from("tender_awards").delete().in("publication_number", excluded.slice(i, i + 200))
      .eq("status", "ny").is("contacted_at", null).select("id");
    if (error) throw new Error(error.message);
    removed += data?.length ?? 0;
  }
  return { notices, skipped, notBuild, winners: rows.length, added, removed };
}
