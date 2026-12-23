/** Browser-safe: regler för schemalagda första-mejl ur leadslistorna (urval, tider och status). */
import { isPrivatePersonOrgNr } from "./sender-identity";
import { LEAD_SOURCES, isLeadFollowupDue, sourceMatch, statusLabel, toLeadItem, type LeadSource } from "./lead-followups";
import { swedishCalendar } from "./restaurant-ob";
import { followUpDate } from "./permit-leads";

/** Företagssöken saknar färdigt första-mejl och skickas via sina mejlmallar. */
export type OutreachSource = Exclude<LeadSource, "foretag">;
export const OUTREACH_SOURCE_KEYS = (Object.keys(LEAD_SOURCES) as LeadSource[]).filter((k): k is OutreachSource => k !== "foretag");
export const isOutreachSource = (v: unknown): v is OutreachSource => typeof v === "string" && (OUTREACH_SOURCE_KEYS as string[]).includes(v);

/** Mejlen går ut mellan 07:00 och 16:00 svensk tid. */
export const OUTREACH_START_HOUR = 7;
export const OUTREACH_END_HOUR = 16;
export const OUTREACH_DAILY_DEFAULT = 100;
export const OUTREACH_DAILY_MAX = 400;
/** Uppföljningar har en helt separat dagskvot och förbrukar inte förstamejlens 400 platser. */
export const OUTREACH_FOLLOWUP_DAILY_MAX = 150;
export type OutreachMailType = "forsta" | "uppfoljning";
export const MAIL_TYPE_LABELS: Record<OutreachMailType, string> = { forsta: "Första mejl", uppfoljning: "Uppföljning" };
export const outreachDailyLimit = (type: OutreachMailType) => type === "uppfoljning" ? OUTREACH_FOLLOWUP_DAILY_MAX : OUTREACH_DAILY_MAX;
/** Per kontroll (var femte minut). Håller sig med marginal under e-postleverantörens tak på 25 mejl per fem minuter. */
export const OUTREACH_RUN_LIMIT = 8;
export const OUTREACH_MAX_ATTEMPTS = 3;
/** Planering går att lägga upp till sex veckor framåt. */
export const OUTREACH_PLAN_DAYS_AHEAD = 42;

/** Vilket avsändarkonto en lista använder: restauranglistorna är signerade Restaurangboken, hantverkarlistan Entreprenadkoll, övriga Byggliggaren. */
export type SenderKey = "byggliggaren" | "restaurangboken" | "entreprenadkoll";
export const SENDER_KEYS: SenderKey[] = ["byggliggaren", "restaurangboken", "entreprenadkoll"];
export const senderKeyFor = (source: OutreachSource): SenderKey => {
  const brand: string = LEAD_SOURCES[source].brand;
  return brand === "Restaurangboken" ? "restaurangboken" : brand === "Entreprenadkoll" ? "entreprenadkoll" : "byggliggaren";
};
export const SENDER_LABELS: Record<SenderKey, string> = { byggliggaren: "Byggliggaren", restaurangboken: "Restaurangboken", entreprenadkoll: "Entreprenadkoll" };

/**
 * Entreprenadkolls lista har eget konto och egen dagskvot (100 förstamejl och 100 uppföljningar, bara vardagar),
 * räknad för sig i databasen (claim_outreach_batch, plan_outreach_followup), så att den aldrig tar plats från de andra listorna.
 */
export type OutreachGroup = "ovriga" | "entreprenadkoll";
export const OUTREACH_GROUPS: OutreachGroup[] = ["ovriga", "entreprenadkoll"];
export const EK_OUTREACH_DAILY_MAX = 100;
export const outreachGroupOf = (source: OutreachSource): OutreachGroup => (senderKeyFor(source) === "entreprenadkoll" ? "entreprenadkoll" : "ovriga");
export const groupDailyMax = (group: OutreachGroup, max: number) => (group === "entreprenadkoll" ? Math.min(max, EK_OUTREACH_DAILY_MAX) : max);
/** Antal planerade förstamejl per dag inom en grupp. */
export function pendingByDateFor(rows: { source: string; send_date: string }[], group: OutreachGroup) {
  const out: Partial<Record<string, number>> = {};
  for (const r of rows) if (isOutreachSource(r.source) && outreachGroupOf(r.source) === group) out[r.send_date] = (out[r.send_date] ?? 0) + 1;
  return out;
}

export type QueueStatus = "planerad" | "skickar" | "skickad" | "misslyckad" | "avbruten" | "hoppad";
export const QUEUE_STATUS_LABELS: Record<QueueStatus, string> = {
  planerad: "Planerad", skickar: "Skickas", skickad: "Skickad", misslyckad: "Misslyckad", avbruten: "Avbruten", hoppad: "Hoppades över",
};

type Raw = Record<string, any>;
export const EMAIL_RE = /^[^\s@<>,;:"'()\\]+@[^\s@<>,;:"'()\\]+\.[a-z]{2,}$/i;
export const isSendableEmail = (v: unknown): v is string => typeof v === "string" && v.length <= 254 && EMAIL_RE.test(v.trim());

/** Samma urval som knappen "Mejl 1" i listorna: nytt lead med e-post, inte kontaktat, inte spärrat och inte borttaget. */
export function applyFirstMailFilter<Q extends { eq: any; is: any; not: any }>(q: Q, source: OutreachSource): Q {
  const d = LEAD_SOURCES[source];
  let out: any = q.eq("status", "ny").is(d.contactedCol, null).is("dismissed_at", null).not("email", "is", null);
  for (const c of d.blockCols) out = out.eq(c, false);
  if ("stage" in d && d.stage) out = out.eq("stage", d.stage);
  for (const [col, value] of Object.entries(sourceMatch(source))) out = out.eq(col, value);
  return out;
}

/** Två listor kan dela tabell (nya och befintliga restauranger); raden måste höra till den lista mejlet skrevs för. */
const wrongList = (source: OutreachSource, raw: Raw) => Object.entries(sourceMatch(source)).some(([col, value]) => (raw[col] === true) !== value);

/** Kontrolleras igen precis före sändning, så att ett lead som hanterats för hand under tiden aldrig får mejlet. Null = skicka. */
export function firstMailSkipReason(source: OutreachSource, raw: Raw | null | undefined): string | null {
  const d = LEAD_SOURCES[source];
  if (!raw) return "Leadet finns inte kvar i listan";
  if (wrongList(source, raw)) return "Hör till en annan lista";
  if (raw.dismissed_at) return "Borttaget ur listan";
  if (raw[d.contactedCol]) return "Redan kontaktad";
  if (raw.status !== "ny") return `Status ändrad till ${statusLabel(raw.status) || "okänd"}`;
  if (d.blockCols.some((c) => raw[c] === true)) return "Spärrad för utskick";
  if ("stage" in d && d.stage && raw.stage !== d.stage) return "Inte klar för utskick";
  if (!isSendableEmail(raw.email)) return "Saknar giltig e-postadress";
  if (isPrivatePersonOrgNr(raw.org_nr ?? raw.pe_org_nr)) return "Enskild firma – kräver samtycke";
  return null;
}

/** Det listans egen "Mejl 1"-knapp sparar, så att uppföljningen efter sju dagar fungerar som vanligt. */
export function contactedPatch(source: OutreachSource, now: Date): Raw {
  const iso = now.toISOString();
  const patch: Raw = { status: "kontaktad", [LEAD_SOURCES[source].contactedCol]: iso };
  if (source === "bygglov") patch.follow_up_at = followUpDate(now);
  if (source === "restaurang_maps") patch.updated_at = iso;
  return patch;
}

/** Uppföljning kontrolleras på nytt precis före sändning, även om den planerats flera veckor i förväg. */
export function followupSkipReason(source: OutreachSource, raw: Raw | null | undefined, now = new Date()): string | null {
  const d = LEAD_SOURCES[source];
  if (!raw) return "Leadet finns inte kvar i listan";
  if (wrongList(source, raw)) return "Hör till en annan lista";
  if (raw.dismissed_at) return "Borttaget ur listan";
  if (!d.followupCol) return "Listan har ingen uppföljning";
  if (raw.status !== "kontaktad") return `Status ändrad till ${statusLabel(raw.status) || "okänd"}`;
  if (raw[d.followupCol]) return "Uppföljning redan skickad";
  if (!raw[d.contactedCol]) return "Första mejlet är inte skickat";
  if (d.blockCols.some((c) => raw[c] === true)) return "Spärrad för utskick";
  if ("stage" in d && d.stage && raw.stage !== d.stage) return "Inte klar för utskick";
  if (!isSendableEmail(raw.email)) return "Saknar giltig e-postadress";
  if (isPrivatePersonOrgNr(raw.org_nr ?? raw.pe_org_nr)) return "Enskild firma – kräver samtycke";
  if (!isLeadFollowupDue(toLeadItem(source, raw), now)) return source === "hantverkare" ? "Det har inte gått sju vardagar sedan första mejlet" : "Det har inte gått sju dagar sedan första mejlet";
  return null;
}

/** Stämplas först när e-postservern har tagit emot uppföljningen. */
export function followupPatch(source: OutreachSource, now: Date): Raw {
  const col = LEAD_SOURCES[source].followupCol;
  if (!col) throw new Error("Listan har ingen uppföljning");
  return { [col]: now.toISOString() };
}

const partsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
function stockholmParts(d: Date) {
  const p: Record<string, string> = {};
  for (const x of partsFmt.formatToParts(d)) p[x.type] = x.value;
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}
export const stockholmDate = (d = new Date()) => stockholmParts(d).date;
export const stockholmHour = (d = new Date()) => stockholmParts(d).hour;
export const isWithinSendWindow = (d = new Date()) => { const h = stockholmHour(d); return h >= OUTREACH_START_HOUR && h < OUTREACH_END_HOUR; };

/** Tidpunkten (UTC) för ett klockslag svensk tid en viss dag, rätt även över sommar- och vintertid. */
export function stockholmTimeToUtc(date: string, hour: number): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  let guess = Date.UTC(y, m - 1, d, hour);
  for (let i = 0; i < 2; i++) {
    const p = stockholmParts(new Date(guess));
    const [py, pm, pd] = p.date.split("-").map(Number) as [number, number, number];
    guess -= Date.UTC(py, pm - 1, pd, p.hour, p.minute) - Date.UTC(y, m - 1, d, hour);
  }
  return new Date(guess);
}

export const isIsoDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));
export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}
/** Röda dagar samt midsommar-, jul- och nyårsafton: då går inga säljmejl, oavsett vad som planerats. */
export function isRedDay(date: string) {
  const cal = swedishCalendar(Number(date.slice(0, 4)));
  return cal.holidays.has(date) || cal.eves.has(date);
}
/** Förvald sänddag: nästa helgfria vardag. */
export function nextSendDate(now = new Date()) {
  let d = addDays(stockholmDate(now), 1);
  while ([0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay()) || isRedDay(d)) d = addDays(d, 1);
  return d;
}

/** Fönstret som återstår en viss dag; null när dagen ligger fel eller fönstret redan har stängt. */
export function sendWindow(date: string, now = new Date()): { start: Date; end: Date } | null {
  if (!isIsoDate(date)) return null;
  const today = stockholmDate(now);
  if (date < today || date > addDays(today, OUTREACH_PLAN_DAYS_AHEAD)) return null;
  const end = stockholmTimeToUtc(date, OUTREACH_END_HOUR);
  const start = new Date(Math.max(stockholmTimeToUtc(date, OUTREACH_START_HOUR).getTime(), now.getTime()));
  return end.getTime() - start.getTime() < 10 * 60000 ? null : { start, end };
}

export const isWeekend = (date: string) => [0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
export type PlanDay = { date: string; start: Date; end: Date; room: number };
/**
 * Sänddagarna för en planering: den valda dagen och därefter kommande vardagar, så långt fram som går att planera.
 * Röda dagar hoppas alltid över, även om en sådan dag valts som första sänddag.
 * Dagar som redan är fulla hoppas över, så det som inte ryms en dag går vidare till nästa vardag.
 */
export function planDays(startDate: string, max: number, pendingByDate: Partial<Record<string, number>>, now = new Date(), weekdaysOnly = false): PlanDay[] {
  if (!isIsoDate(startDate)) return [];
  const out: PlanDay[] = [];
  const last = addDays(stockholmDate(now), OUTREACH_PLAN_DAYS_AHEAD);
  for (let d = startDate; d <= last; d = addDays(d, 1)) {
    // Hantverkarlistan går aldrig på helger, inte ens när en helgdag valts som första sänddag.
    if (isRedDay(d) || ((weekdaysOnly || d !== startDate) && isWeekend(d))) continue;
    const w = sendWindow(d, now);
    const room = max - (pendingByDate[d] ?? 0);
    if (w && room > 0) out.push({ date: d, start: w.start, end: w.end, room });
  }
  return out;
}
/** Fyller dagarna i tur och ordning upp till varje dags utrymme, jämnt utspritt inom dagen. Det som inte ryms lämnas kvar. */
export function fillDays<T>(items: T[], days: PlanDay[]): { item: T; date: string; at: Date }[] {
  const out: { item: T; date: string; at: Date }[] = [];
  let i = 0;
  for (const day of days) {
    const part = items.slice(i, i + day.room);
    if (!part.length) break;
    const slots = spreadSlots(part.length, day.start, day.end);
    part.forEach((item, n) => out.push({ item, date: day.date, at: slots[n]! }));
    i += part.length;
  }
  return out;
}

/** Jämnt utspridda tidpunkter över fönstret, så att mejlen aldrig går i klump. */
export function spreadSlots(count: number, start: Date, end: Date): Date[] {
  const step = (end.getTime() - start.getTime()) / Math.max(count, 1);
  return Array.from({ length: count }, (_, i) => new Date(Math.floor((start.getTime() + (i + 0.5) * step) / 1000) * 1000));
}

/** Turas om mellan listorna så att en stor lista inte tränger undan de små när dagstaket nås. */
export function interleave<T>(lists: T[][], max: number): T[] {
  const out: T[] = [];
  for (let i = 0; out.length < max; i++) {
    let any = false;
    for (const l of lists) {
      const item = l[i];
      if (item === undefined) continue;
      any = true;
      if (out.length < max) out.push(item);
    }
    if (!any) break;
  }
  return out;
}

export const clampDailyMax = (v: unknown) => Math.min(OUTREACH_DAILY_MAX, Math.max(1, Math.round(Number(v) || OUTREACH_DAILY_DEFAULT)));
