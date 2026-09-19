import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Företagsidentifiering av besökare.
 *
 * Vi identifierar vilken organisation (nätverk) ett besök kommer från via
 * Cloudflares uppgift om nätverksägare – ingen personuppgift och ingen
 * extern datamäklare. Konsument-/mobiloperatörer filtreras bort eftersom
 * de inte pekar på ett företag.
 */

const INPUT = z.object({
  days: z.number().int().min(1).max(365).default(30),
});

export type CompanyVisit = {
  org: string;
  visits: number;
  sessions: number;
  visitors: number;
  firstSeen: string;
  lastSeen: string;
  paths: { path: string; count: number }[];
  country: string | null;
  city: string | null;
  searchName: string;
};

/** Nätverk som är konsument-/mobiloperatörer, moln eller bottar – inte företagsbesök. */
const CONSUMER_PATTERNS = [
  "telia", "telenor", "tele2", "com hem", "comhem", "bahnhof", "bredband2",
  "ownit", "hi3g", "tre ", "3 sverige", "boxer", "sappa", "ip-only", "ipo",
  "iptelecom", "fibra", "allt i ett", "stadsnat", "stadsnät", "open universe",
  "alltele", "obenetwork", "port80", "serverius",
  "google", "amazon", "microsoft", "azure", "cloudflare", "digitalocean",
  "hetzner", "ovh", "linode", "oracle", "akamai", "fastly", "facebook",
  "apple", "vodafone", "orange", "deutsche telekom", "t-mobile", "verizon",
  "at&t", "comcast", "charter", "starlink", "datacamp", "m247", "leaseweb",
  "contabo", "choopa", "vultr", "scaleway", "zscaler", "private customer",
  "residential", "broadband", "mobile", "mobil", "cellular", "isp",
];

function isCompanyOrg(org: string): boolean {
  const l = org.toLowerCase();
  if (l.length < 3) return false;
  return !CONSUMER_PATTERNS.some((p) => l.includes(p));
}

/** Snyggar till namnet så det går att söka efter företaget. */
function searchableName(org: string): string {
  return org
    .replace(/^AS\d+\s*/i, "")
    .replace(/\b(AB|Ltd|LLC|Inc|GmbH|Oy|A\/S|AS|SARL|BV|Limited)\b\.?/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export const getCompanyVisits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => INPUT.parse(data ?? {}))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Endast administratör");

    const since = new Date(Date.now() - data.days * 24 * 60 * 60 * 1000).toISOString();

    const { data: rows, error } = await supabaseAdmin
      .from("page_views")
      .select("as_org, path, ts, session_id, visitor_id, country, city")
      .gte("ts", since)
      .not("as_org", "is", null)
      .order("ts", { ascending: false })
      .limit(20000);

    if (error) throw new Error(error.message);

    const map = new Map<
      string,
      CompanyVisit & { _sessions: Set<string>; _visitors: Set<string>; _paths: Map<string, number> }
    >();

    for (const row of rows ?? []) {
      const org = (row.as_org ?? "").trim();
      if (!org || !isCompanyOrg(org)) continue;

      let entry = map.get(org);
      if (!entry) {
        entry = {
          org,
          searchName: searchableName(org),
          visits: 0,
          sessions: 0,
          visitors: 0,
          firstSeen: row.ts,
          lastSeen: row.ts,
          paths: [],
          country: row.country ?? null,
          city: row.city ?? null,
          _sessions: new Set(),
          _visitors: new Set(),
          _paths: new Map(),
        };
        map.set(org, entry);
      }

      entry.visits += 1;
      entry._sessions.add(row.session_id);
      entry._visitors.add(row.visitor_id);
      entry._paths.set(row.path, (entry._paths.get(row.path) ?? 0) + 1);
      if (row.ts > entry.lastSeen) entry.lastSeen = row.ts;
      if (row.ts < entry.firstSeen) entry.firstSeen = row.ts;
      if (!entry.city && row.city) entry.city = row.city;
      if (!entry.country && row.country) entry.country = row.country;
    }

    const list: CompanyVisit[] = [...map.values()]
      .map((e) => ({
        org: e.org,
        searchName: e.searchName,
        visits: e.visits,
        sessions: e._sessions.size,
        visitors: e._visitors.size,
        firstSeen: e.firstSeen,
        lastSeen: e.lastSeen,
        country: e.country,
        city: e.city,
        paths: [...e._paths.entries()]
          .map(([path, count]) => ({ path, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
      }))
      .sort((a, b) => b.visits - a.visits || b.lastSeen.localeCompare(a.lastSeen));

    const identifiedRows = (rows ?? []).filter((r) => r.as_org && isCompanyOrg(r.as_org.trim())).length;

    return {
      companies: list.slice(0, 200),
      totalRows: rows?.length ?? 0,
      identifiedRows,
    };
  });
