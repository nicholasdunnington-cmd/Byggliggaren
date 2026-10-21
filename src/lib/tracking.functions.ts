import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const TRACKING_SCHEMA = z.object({
  path: z.string(),
  session_id: z.string(),
  visitor_id: z.string(),
  referrer: z.string().nullable().optional(),
  user_agent: z.string().nullable().optional(),
  platform: z.string().nullable().optional(),
  user_id: z.string().uuid().nullable().optional(),
});

const SWEDISH_REGION_NAMES: Record<string, string> = {
  stockholm: "Stockholms län",
  uppsala: "Uppsala län",
  södermanland: "Södermanlands län",
  ostergotland: "Östergötlands län",
  "östergötland": "Östergötlands län",
  jonkoping: "Jönköpings län",
  "jönköping": "Jönköpings län",
  kronoberg: "Kronobergs län",
  kalmar: "Kalmars län",
  gotland: "Gotlands län",
  blekinge: "Blekinge län",
  skane: "Skåne län",
  "skåne": "Skåne län",
  halland: "Hallands län",
  "vastra gotaland": "Västra Götalands län",
  "västra götaland": "Västra Götalands län",
  varmland: "Värmlands län",
  "värmland": "Värmlands län",
  orebro: "Örebro län",
  "örebro": "Örebro län",
  vastmanland: "Västmanlands län",
  "västmanland": "Västmanlands län",
  dalarna: "Dalarnas län",
  gavleborg: "Gävleborgs län",
  "gävleborg": "Gävleborgs län",
  vasternorrland: "Västernorrlands län",
  "västernorrland": "Västernorrlands län",
  jamtland: "Jämtlands län",
  "jämtland": "Jämtlands län",
  vasterbotten: "Västerbottens län",
  "västerbotten": "Västerbottens län",
  norrbotten: "Norrbottens län",
};

const SWEDISH_REGION_CODES: Record<string, string> = {
  ab: "Stockholms län",
  c: "Uppsala län",
  d: "Södermanlands län",
  e: "Östergötlands län",
  f: "Jönköpings län",
  g: "Kronobergs län",
  h: "Kalmars län",
  i: "Gotlands län",
  k: "Blekinge län",
  m: "Skåne län",
  n: "Hallands län",
  o: "Västra Götalands län",
  s: "Värmlands län",
  t: "Örebro län",
  u: "Västmanlands län",
  w: "Dalarnas län",
  x: "Gävleborgs län",
  y: "Västernorrlands län",
  z: "Jämtlands län",
  ac: "Västerbottens län",
  bd: "Norrbottens län",
};

function normalizeRegion(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // ISO/Cloudflare codes are usually short (1–2 letters). Try code map first.
  const lower = trimmed.toLowerCase();
  if (lower.length <= 3 && SWEDISH_REGION_CODES[lower]) {
    return SWEDISH_REGION_CODES[lower];
  }

  // Strip common suffixes and diacritics for name matching.
  const normalized = lower
    .replace(/län$/i, "")
    .replace(/county$/i, "")
    .replace(/s$/i, "") // blekinge -> bleking (no) but map uses blekinge
    .trim();
  if (SWEDISH_REGION_NAMES[normalized]) return SWEDISH_REGION_NAMES[normalized];
  if (SWEDISH_REGION_NAMES[lower]) return SWEDISH_REGION_NAMES[lower];

  // Return the raw value if it clearly is a Swedish county name variant we missed.
  if (lower.includes("län") || lower.includes("county") || SWEDISH_REGION_NAMES[lower.replace(/s$/, "")]) {
    const candidate = SWEDISH_REGION_NAMES[lower.replace(/s$/, "")];
    if (candidate) return candidate;
  }

  return trimmed;
}

export const trackPageViewServer = createServerFn({ method: "POST" })
  .inputValidator((data) => TRACKING_SCHEMA.parse(data))
  .handler(async ({ data }) => {
    try {
      const [{ getRequest }, { supabaseAdmin }] = await Promise.all([
        import("@tanstack/react-start/server"),
        import("@/integrations/supabase/client.server"),
      ]);

      const request = getRequest();
      // Never accept a claimed account ID without validating the bearer session.
      const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
      let verifiedUserId: string | null = null;
      if (bearer && data.user_id) {
        const { data: auth, error: authError } = await supabaseAdmin.auth.getUser(bearer);
        if (!authError && auth.user?.id === data.user_id) verifiedUserId = auth.user.id;
      }
      const cf = (request as any)?.cf as any;
      const country = (cf?.country as string | undefined) ?? null;
      const city = (cf?.city as string | undefined) ?? null;
      const regionRaw = (cf?.region as string | undefined) ?? (cf?.regionCode as string | undefined) ?? null;
      const region = country === "SE" ? normalizeRegion(regionRaw) : normalizeRegion(regionRaw) ?? regionRaw ?? null;
      const asnRaw = cf?.asn;
      const asn = typeof asnRaw === "number" ? asnRaw : Number.isFinite(Number(asnRaw)) ? Number(asnRaw) : null;
      const asOrg = typeof cf?.asOrganization === "string" ? cf.asOrganization.trim() || null : null;

      // Dubblettskydd: samma besökare + sida inom 60 s räknas en gång
      // (dubbla laddningar, länkskannrar, flera flikar).
      const since = new Date(Date.now() - 60_000).toISOString();
      const { data: dup } = await supabaseAdmin
        .from("page_views")
        .select("id")
        .eq("visitor_id", data.visitor_id)
        .eq("session_id", data.session_id)
        .eq("path", data.path)
        .filter("user_id", verifiedUserId ? "eq" : "is", verifiedUserId ?? "null")
        .gte("ts", since)
        .limit(1);
      if (dup && dup.length > 0) return { ok: true, deduped: true };

      const { error } = await supabaseAdmin.from("page_views").insert({
        path: data.path,
        session_id: data.session_id,
        visitor_id: data.visitor_id,
        referrer: data.referrer ?? null,
        user_agent: data.user_agent ?? null,
        platform: data.platform ?? null,
        user_id: verifiedUserId,
        country,
        city,
        region: region as any,
        asn,
        as_org: asOrg,
        ...({ site: (() => { const h = request?.headers.get("x-forwarded-host") || request?.headers.get("host") || ""; return /restaurangboken\.se/i.test(h) ? "personalloggen" : /pizz(a|eria)registret\.se/i.test(h) ? "pizza" : "byggliggaren"; })() } as any),

      });

      if (error) {
        console.error("[tracking] page_view insert failed:", error.message);
      }
      return { ok: !error };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[tracking] trackPageViewServer failed:", message);
      return { ok: false };
    }
  });
