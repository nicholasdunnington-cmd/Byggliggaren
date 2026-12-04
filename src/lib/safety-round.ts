/** Browser-safe: skyddsrondens checklista, regler och påminnelselogik. Delas av sidan, serverfunktionerna, PDF:en och testerna. */
import { z } from "zod";
import { splitRole } from "./safety-roles";

export type ItemStatus = "" | "ok" | "deviation" | "na";
export type RoundItem = { id: string; category: string; label: string; status: ItemStatus };
export type Participant = { name: string; company: string; role: string };
export type TemplateItem = { id: string; category: string; label: string };

export const SAFETY_CATEGORIES = [
  "Ordning och tillträdesleder",
  "Fallskydd och ställningar",
  "El och belysning",
  "Personlig skyddsutrustning",
  "Maskiner, verktyg och lyft",
  "Damm, kemikalier och buller",
  "Brand och första hjälpen",
  "Personalutrymmen och information",
] as const;
/** Egna punkter utan passande rubrik hamnar här. */
export const OTHER_CATEGORY = "Projektets egna punkter";

const T = (id: string, c: number, label: string): TemplateItem => ({ id, category: SAFETY_CATEGORIES[c]!, label });
/** Grundchecklistan. Id:n är stabila: de används för att stänga av punkter per projekt. */
export const DEFAULT_ITEMS: TemplateItem[] = [
  T("ordning-vagar", 0, "Gång- och transportvägar är fria och halkfria"),
  T("ordning-material", 0, "Material och avfall är upplagt och sorterat"),
  T("ordning-avsparrning", 0, "Avspärrningar och skyltning finns på plats"),
  T("fall-racken", 1, "Skyddsräcken och fotlister är hela och monterade"),
  T("fall-oppningar", 1, "Hål och öppningar är täckta eller avspärrade"),
  T("fall-stallning", 1, "Ställningar är skyltade och kontrollerade"),
  T("fall-stegar", 1, "Stegar och arbetsbockar är hela och används rätt"),
  T("el-centraler", 2, "Byggcentraler är hela och låsta"),
  T("el-kablar", 2, "Kablar är upphängda eller skyddade"),
  T("el-belysning", 2, "Belysningen räcker i arbetsområden och trapphus"),
  T("psu-grund", 3, "Hjälm, skyddsskor och varselkläder används"),
  T("psu-behov", 3, "Ögon-, hörsel- och andningsskydd används vid behov"),
  T("maskin-skick", 4, "Maskiner och verktyg har skydd och är i gott skick"),
  T("maskin-lyft", 4, "Lyftredskap, kranar och hissar är besiktade"),
  T("maskin-utbildning", 4, "Förare och användare har rätt utbildning"),
  T("kemi-damm", 5, "Dammande arbeten har utsug eller vattenbegjutning"),
  T("kemi-blad", 5, "Säkerhetsdatablad finns för kemiska produkter"),
  T("kemi-forvaring", 5, "Kemikalier är märkta och förvaras säkert"),
  T("brand-slackare", 6, "Brandsläckare finns, syns och är kontrollerade"),
  T("brand-utrymning", 6, "Utrymningsvägar är fria och skyltade"),
  T("brand-forstahjalpen", 6, "Första hjälpen-utrustning och ögonskölj finns"),
  T("brand-heta", 6, "Tillstånd finns för heta arbeten"),
  T("bod-skick", 7, "Bodar och personalutrymmen är städade och fungerar"),
  T("bod-plan", 7, "Arbetsmiljöplanen är aktuell och tillgänglig"),
];

export const MAX_CUSTOM_ITEMS = 30;
export const MAX_ROUND_ITEMS = 80;
/** Public wording: the regulation requires regular investigation and a written action plan, not the word "skyddsrond". */
export const SAFETY_ROUND_LEGAL_TEXT = "Arbetsmiljöverkets föreskrifter om systematiskt arbetsmiljöarbete (AFS 2023:1) kräver att arbetsgivaren regelbundet undersöker arbetsförhållandena, bedömer riskerna skriftligt och för in det som inte åtgärdas direkt i en handlingsplan med ansvarig och datum, i samverkan med skyddsombud och arbetstagare. Föreskrifterna nämner inte ordet skyddsrond, men skyddsronden är det vanligaste sättet att göra undersökningen. På byggarbetsplatsen samordnas arbetet av BAS-U enligt reglerna om byggarbetsmiljösamordning (AFS 2023:3).";
export const SAFETY_ROUND_DISCLAIMER = "Checklistan är ett stöd för skyddsronden. Ansvaret för arbetsmiljön ligger kvar hos byggherren, BAS-P och BAS-U.";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => { const x = new Date(`${d}T12:00:00Z`); return Number.isFinite(x.getTime()) && x.toISOString().slice(0, 10) === d; }, "Ogiltigt datum");
const itemId = z.string().regex(/^[a-z0-9-]{1,60}$/);
const label = z.string().trim().min(2).max(160);
const category = z.string().trim().min(1).max(60);
export const templateItemSchema = z.object({ id: itemId, category, label });
export const roundItemSchema = templateItemSchema.extend({ status: z.enum(["", "ok", "deviation", "na"]) });
export const participantSchema = z.object({ name: z.string().trim().min(1).max(120), company: z.string().trim().max(120), role: z.string().trim().max(60) });
const projectId = z.string().uuid();
const roundId = z.string().uuid();

export const roundSaveSchema = z.object({
  projectId, roundId, date: day,
  responsibleName: z.string().trim().max(120), repName: z.string().trim().max(120),
  participants: z.array(participantSchema).max(30), items: z.array(roundItemSchema).min(1).max(MAX_ROUND_ITEMS),
  note: z.string().max(4000),
});
/** Nya datum är dagens datum; äldre ronders redan sparade datum får behållas. */
export function safetyRoundDateError(date: string, today: string, savedDate: string | null = null): string | null {
  if (date > today) return "Ronden kan inte dateras framåt i tiden";
  if (date < today && date !== savedDate) return "Skyddsronden kan inte dateras till ett tidigare datum än idag";
  return null;
}
export const deviationSaveSchema = z.object({
  projectId, roundId, itemId,
  description: z.string().trim().min(1, "Beskriv bristen").max(2000), action: z.string().trim().max(2000), responsible: z.string().trim().max(160),
  dueDate: day.nullable(),
  /** Befintlig bild behålls med `path`, ny bild skickas som komprimerad JPEG, null tar bort bilden. */
  photo: z.object({ path: z.string().max(300).optional(), base64: z.string().max(1_300_000).optional() }).refine((p) => Boolean(p.path) !== Boolean(p.base64), "Ogiltig bild").nullable(),
});
export const signSchema = z.object({ projectId, roundId, name: z.string().trim().min(2, "Skriv ditt namn").max(120), approved: z.literal(true), repConfirmed: z.boolean() });

export const INTERVALS = [{ days: 7, label: "Varje vecka" }, { days: 14, label: "Varannan vecka" }, { days: 28, label: "Var fjärde vecka" }] as const;
export const WEEKDAYS = ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"] as const;
export const SAFETY_TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const email = z.string().trim().toLowerCase().email().max(200);

export type SafetySettings = {
  reminderEnabled: boolean; intervalDays: 7 | 14 | 28; weekday: number; time: string;
  notifyEmail: boolean; notifyApp: boolean; toAdmins: boolean; toBasU: boolean; toRep: boolean;
  extraEmails: string[]; hiddenItems: string[]; customItems: TemplateItem[];
};
/** Av från start: inga påminnelser går ut förrän projektets admin själv slår på dem. */
export const DEFAULT_SETTINGS: SafetySettings = {
  reminderEnabled: false, intervalDays: 7, weekday: 0, time: "07:00",
  notifyEmail: true, notifyApp: true, toAdmins: true, toBasU: true, toRep: true,
  extraEmails: [], hiddenItems: [], customItems: [],
};
export const settingsSchema = z.object({
  projectId,
  reminderEnabled: z.boolean(), intervalDays: z.union([z.literal(7), z.literal(14), z.literal(28)]),
  weekday: z.number().int().min(0).max(6), time: z.string().refine((t) => SAFETY_TIME_OPTIONS.includes(t), "Ogiltig tid"),
  notifyEmail: z.boolean(), notifyApp: z.boolean(), toAdmins: z.boolean(), toBasU: z.boolean(), toRep: z.boolean(),
  extraEmails: z.array(email).max(5), hiddenItems: z.array(itemId).max(100), customItems: z.array(templateItemSchema).max(MAX_CUSTOM_ITEMS),
});

type SettingsRow = {
  reminder_enabled: boolean; interval_days: number; weekday: number; time_local: string; notify_email: boolean; notify_app: boolean;
  to_admins: boolean; to_bas_u: boolean; to_rep: boolean; extra_emails: string[] | null; hidden_items: string[] | null; custom_items: unknown;
};
export function parseTemplateItems(value: unknown): TemplateItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => { const r = templateItemSchema.safeParse(v); return r.success ? [r.data] : []; });
}
export function parseRoundItems(value: unknown): RoundItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => { const r = roundItemSchema.safeParse(v); return r.success ? [r.data] : []; });
}
type SuggestPerson = { name: string; company: string; tags: string[] };
export type LastRound = { responsibleName: string; repName: string; participants: Participant[] } | null;
/**
 * Förslag till ett nytt protokoll: taggade personer i projektet först, sedan förra godkända ronden
 * och sist den som fyller i. Förslagen går alltid att ändra i protokollet.
 */
export function roundSuggestions(input: { people: SuggestPerson[]; last: LastRound; me: string }) {
  const uniq = (list: string[]) => [...new Set(list.map((s) => s.trim()).filter(Boolean))];
  const tagged = (tag: string) => input.people.filter((p) => p.tags.includes(tag));
  const responsible = uniq([...tagged("BAS-U").map((p) => p.name), input.last?.responsibleName ?? "", input.me]);
  const rep = uniq([...tagged("Skyddsombud").map((p) => p.name), input.last?.repName ?? ""]);
  const seen = new Set<string>();
  const participants = [
    ...input.people.filter((p) => p.tags.length).map((p) => ({ name: p.name.trim(), company: p.company, role: p.tags.join(", ") })),
    ...(input.last?.participants ?? []),
  ].filter((p) => p.name && !seen.has(p.name) && Boolean(seen.add(p.name))).slice(0, 30);
  const names = new Set<string>();
  const everyone = [...input.people.filter((p) => p.tags.length), ...input.people.filter((p) => !p.tags.length)]
    .map((p) => ({ name: p.name.trim(), company: p.company })).filter((p) => p.name && !names.has(p.name) && Boolean(names.add(p.name)));
  return { responsible, rep, participants, everyone };
}
export type DiarySafetyRound = { id: string; roundNo: number; signedName: string | null; checked: number; deviations: number };
/** Godkända protokoll visas i Entreprenaddagboken den dag ronden gicks; utkast förs aldrig in. */
export function diarySafetyRounds(rows: { id: string; round_no: number; round_date: string; status: string; signed_name: string | null; items: unknown }[], date: string): DiarySafetyRound[] {
  return rows.filter((r) => r.status === "signed" && r.round_date === date).sort((a, b) => a.round_no - b.round_no).map((r) => {
    const items = parseRoundItems(r.items);
    return { id: r.id, roundNo: r.round_no, signedName: r.signed_name, checked: items.filter((i) => i.status !== "na").length, deviations: items.filter((i) => i.status === "deviation").length };
  });
}
export function diarySafetyRoundLine(r: DiarySafetyRound) {
  const result = r.deviations ? `${r.deviations} ${r.deviations === 1 ? "avvikelse" : "avvikelser"}` : "inga avvikelser";
  return `Skyddsrond nr ${r.roundNo}: ${r.checked} punkter kontrollerade, ${result}${r.signedName ? `. Protokollet godkänt av ${r.signedName}` : ""}.`;
}
export function parseParticipants(value: unknown): Participant[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => { const r = participantSchema.safeParse(v); return r.success ? [r.data] : []; });
}
export function settingsFromRow(row: SettingsRow | null | undefined): SafetySettings {
  if (!row) return DEFAULT_SETTINGS;
  return {
    reminderEnabled: row.reminder_enabled, intervalDays: row.interval_days === 14 ? 14 : row.interval_days === 28 ? 28 : 7,
    weekday: row.weekday, time: row.time_local, notifyEmail: row.notify_email, notifyApp: row.notify_app,
    toAdmins: row.to_admins, toBasU: row.to_bas_u, toRep: row.to_rep,
    extraEmails: row.extra_emails ?? [], hiddenItems: row.hidden_items ?? [], customItems: parseTemplateItems(row.custom_items),
  };
}

/** Projektets checklista: grundpunkterna utom de avstängda, följt av projektets egna. */
export function effectiveTemplate(settings: Pick<SafetySettings, "hiddenItems" | "customItems">): TemplateItem[] {
  const hidden = new Set(settings.hiddenItems);
  const seen = new Set<string>();
  return [...DEFAULT_ITEMS.filter((i) => !hidden.has(i.id)), ...settings.customItems].filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}
export const newRoundItems = (template: TemplateItem[]): RoundItem[] => template.map((i) => ({ ...i, status: "" }));
export const customItemId = (random: string) => `egen-${random.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12)}`;

/** Rubrikerna i den ordning de ska visas: grundrubrikerna först, sedan egna. */
export function groupItems<I extends { category: string }>(items: I[]): { category: string; items: I[] }[] {
  const order: string[] = [...SAFETY_CATEGORIES];
  for (const i of items) if (!order.includes(i.category)) order.push(i.category);
  return order.map((c) => ({ category: c, items: items.filter((i) => i.category === c) })).filter((g) => g.items.length > 0);
}
export function roundProgress(items: RoundItem[]) {
  const count = (s: ItemStatus) => items.filter((i) => i.status === s).length;
  const done = items.length - count("");
  return { total: items.length, done, ok: count("ok"), deviations: count("deviation"), na: count("na"), percent: items.length ? Math.round((done / items.length) * 100) : 0 };
}
/** Vad som saknas innan protokollet får godkännas; tom lista betyder klart. */
export function signBlockers(input: { items: RoundItem[]; deviationItemIds: string[]; responsibleName: string }): string[] {
  const out: string[] = [];
  const p = roundProgress(input.items);
  if (p.total === 0) out.push("Checklistan saknar punkter");
  if (p.done < p.total) out.push(`${p.total - p.done} ${p.total - p.done === 1 ? "punkt är" : "punkter är"} inte genomgångna`);
  if (p.total > 0 && p.na === p.total) out.push("Minst en punkt måste vara kontrollerad");
  const saved = new Set(input.deviationItemIds);
  const missing = input.items.filter((i) => i.status === "deviation" && !saved.has(i.id)).length;
  if (missing) out.push(`${missing} ${missing === 1 ? "avvikelse saknar" : "avvikelser saknar"} beskrivning`);
  if (!input.responsibleName.trim()) out.push("Ansvarig för ronden saknas");
  return out;
}

const dayNumber = (d: string) => Math.round(Date.parse(`${d}T12:00:00Z`) / 86_400_000);
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
/** Så länge efter vald tid får påminnelsen gå ut, ifall en körning uteblir. */
export const SAFETY_REMINDER_WINDOW_MINUTES = 45;
/**
 * Påminnelsen går ut på vald veckodag och tid, tidigast `intervalDays` efter den förra,
 * och aldrig om dagens rond redan är godkänd.
 */
export function safetyReminderDue(input: {
  settings: Pick<SafetySettings, "reminderEnabled" | "intervalDays" | "weekday" | "time">;
  today: string; weekday: number; nowMinutes: number; lastReminder: string | null; lastSignedRound: string | null;
  start?: string | null; end?: string | null;
}) {
  const { settings: s } = input;
  if (!s.reminderEnabled || s.weekday !== input.weekday) return false;
  const start = Number(s.time.slice(0, 2)) * 60 + Number(s.time.slice(3, 5));
  if (input.nowMinutes < start || input.nowMinutes - start >= SAFETY_REMINDER_WINDOW_MINUTES) return false;
  if (input.start && input.today < input.start) return false;
  if (input.end && input.today > input.end) return false;
  if (input.lastSignedRound === input.today) return false;
  return input.lastReminder === null || daysBetween(input.lastReminder, input.today) >= s.intervalDays;
}

export type ReminderAdmin = { userId: string; email: string | null };
export type ReminderPerson = { name: string; role: string | null; email: string | null };
/** Vilka som får påminnelsen. Notis i appen går bara till konton med behörighet till projektet. */
export function reminderRecipients(settings: SafetySettings, admins: ReminderAdmin[], people: ReminderPerson[]) {
  const emails = new Set<string>();
  const users = new Set<string>();
  const add = (v: string | null | undefined) => { const e = (v ?? "").trim().toLowerCase(); if (email.safeParse(e).success) emails.add(e); };
  if (settings.toAdmins) for (const a of admins) { users.add(a.userId); add(a.email); }
  for (const p of people) {
    const { tags } = splitRole(p.role);
    if ((settings.toBasU && tags.includes("BAS-U")) || (settings.toRep && tags.includes("Skyddsombud"))) {
      add(p.email);
      const account = admins.find((a) => a.email && p.email && a.email.toLowerCase() === p.email.trim().toLowerCase());
      if (account) users.add(account.userId);
    }
  }
  for (const e of settings.extraEmails) add(e);
  return { emails: settings.notifyEmail ? [...emails] : [], users: settings.notifyApp ? [...users] : [] };
}
export const intervalLabel = (days: number) => INTERVALS.find((i) => i.days === days)?.label ?? "Varje vecka";

export type SafetyPhoto = { path: string; url: string };
export type SafetyDeviation = {
  id: string; roundId: string; roundNo: number; roundDate: string; itemId: string; itemLabel: string;
  description: string; action: string; responsible: string; dueDate: string | null; photo: SafetyPhoto | null;
  resolvedAt: string | null; resolvedName: string | null;
};
export type SafetyRound = {
  id: string; roundNo: number; date: string; status: "draft" | "signed"; responsibleName: string; repName: string; repConfirmed: boolean;
  participants: Participant[]; items: RoundItem[]; note: string; signedName: string | null; signedEmail: string | null; signedAt: string | null;
};
export type SafetyRoundSummary = {
  id: string; roundNo: number; date: string; status: "draft" | "signed"; responsibleName: string; signedName: string | null; signedAt: string | null;
  total: number; deviations: number;
};
export type SafetyPerson = { name: string; company: string; tags: string[]; hasEmail: boolean };
