/** Browser-safe: varma leads – mottagare av utskick som sedan besökt sajten, stannat och klickat runt. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[0-9a-f]{32}$/;
export const isLeadMailRef = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
export const isLeadToken = (v: unknown): v is string => typeof v === "string" && TOKEN_RE.test(v);

/** Minst så här länge aktivt på sajten, och dessutom mer än en sida eller minst ett klick. */
export const WARM_MIN_ACTIVE_MS = 60_000;
export const WARM_LOOKBACK_DAYS = 45;

const OWN_LINK = /https:\/\/(?:www\.)?(?:byggliggaren\.(?:com|eu)|restaurangboken\.se|entreprenadkoll\.se)(?:\/[^\s"'<>()[\]]*)?/g;
function tagUrl(url: string, ref: string, amp: string) {
  const trail = url.match(/[.,;:!?]+$/)?.[0] ?? "";
  let base = trail ? url.slice(0, -trail.length) : url;
  if (/[?&;]m=/.test(base)) return url;
  const hashAt = base.indexOf("#");
  const hash = hashAt >= 0 ? base.slice(hashAt) : "";
  if (hashAt >= 0) base = base.slice(0, hashAt);
  return `${base}${base.includes("?") ? amp : "?"}m=${ref}${hash}${trail}`;
}
/**
 * Märker länkarna till de egna sajterna med utskickets id, så att ett besök kan kopplas till rätt företag.
 * I HTML märks bara själva länkmålet – den synliga texten lämnas orörd.
 */
export function tagLeadLinks(content: string, ref: string, html = false): string {
  if (!isLeadMailRef(ref)) return content;
  if (!html) return content.replace(OWN_LINK, (url) => tagUrl(url, ref, "&"));
  return content.replace(/href="([^"]+)"/g, (whole, href: string) => {
    OWN_LINK.lastIndex = 0;
    const match = OWN_LINK.exec(href);
    OWN_LINK.lastIndex = 0;
    return match && match.index === 0 && match[0] === href ? `href="${tagUrl(href, ref, "&amp;")}"` : whole;
  });
}

/** Läser utskickets id (m) eller den personliga startlänkens kod (t) ur adressen. */
export function leadRefFromLocation(pathname: string, search: string): { kind: "m" | "t"; value: string } | null {
  const params = new URLSearchParams(search);
  const m = params.get("m");
  if (isLeadMailRef(m)) return { kind: "m", value: m.toLowerCase() };
  const t = params.get("t");
  if (isLeadToken(t) && /(^|[-/])start\/?$/.test(pathname)) return { kind: "t", value: t };
  return null;
}

export type VisitEvent = { event_name: string; path: string; ts: string; meta: unknown };
export type VisitSummary = { activeMs: number; pages: string[]; clicks: number; lastTs: string };

/** Räknar aktiv tid (högsta mätvärdet per sidvisning), öppnade sidor och klick från och med besöket via mejlet. */
export function summarizeVisit(events: VisitEvent[], sinceTs: string): VisitSummary {
  const from = new Date(sinceTs).getTime() - 60_000;
  const perPage = new Map<string, number>();
  const pages: string[] = [];
  let clicks = 0;
  let lastTs = sinceTs;
  for (const e of events) {
    if (new Date(e.ts).getTime() < from) continue;
    if (e.ts > lastTs) lastTs = e.ts;
    if (e.event_name === "click") { clicks++; continue; }
    if (e.event_name !== "page_time") continue;
    const meta = (e.meta ?? {}) as { page_id?: unknown; active_ms?: unknown };
    const ms = typeof meta.active_ms === "number" && Number.isFinite(meta.active_ms) ? Math.max(0, meta.active_ms) : 0;
    const id = typeof meta.page_id === "string" ? meta.page_id : `${e.path}:${e.ts}`;
    perPage.set(id, Math.max(perPage.get(id) ?? 0, ms));
    if (!pages.includes(e.path)) pages.push(e.path);
  }
  return { activeMs: [...perPage.values()].reduce((a, b) => a + b, 0), pages, clicks, lastTs };
}

export function mergeVisits(a: VisitSummary, b: VisitSummary): VisitSummary {
  return { activeMs: a.activeMs + b.activeMs, pages: [...new Set([...a.pages, ...b.pages])], clicks: a.clicks + b.clicks, lastTs: a.lastTs > b.lastTs ? a.lastTs : b.lastTs };
}

/** Mer än en minut på sajten och klickat runt (flera sidor eller minst ett klick). */
export const isWarmVisit = (v: VisitSummary) => v.activeMs >= WARM_MIN_ACTIVE_MS && (v.pages.length >= 2 || v.clicks >= 1);

export function durationLabel(ms: number) {
  const total = Math.round(ms / 1000);
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return min ? `${min} min${sec ? ` ${sec} s` : ""}` : `${sec} s`;
}

export type WarmLead = {
  key: string; source: string; sourceLabel: string; listPath: string;
  name: string; company: string; city: string; phone: string | null; email: string | null; status: string;
  sentAt: string | null; activeMs: number; pages: string[]; clicks: number; lastVisit: string;
};
