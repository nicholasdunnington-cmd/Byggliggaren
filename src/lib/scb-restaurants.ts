import { withMailSender } from "./mail-sender-person";
import { outreachMediaLines, outreachMediaLinkLabel } from "./outreach-media";
import { SENDER_LEGAL_LINE } from "./sender-identity";
/** Browser-safe helpers for the SCB restaurant register (Restaurangboken leads). */
export const SCB_SNI_CODES = {
  "56110": "Restaurang",
  "56120": "Mobil restaurang",
  "56300": "Bar",
  "47241": "Konditori",
  "10710": "Bageri",
} as const;
export type ScbSni = keyof typeof SCB_SNI_CODES;

/** Newly discovered SCB workplaces during the last seven days; not a verified opening date. */
export function isRecentScbLead(firstSeenAt: string, now = new Date()): boolean {
  const seen = Date.parse(firstSeenAt);
  const end = now.getTime();
  return Number.isFinite(seen) && seen >= end - 7 * 86400000 && seen <= end;
}

export const SCB_STATUSES = ["ny", "kontaktad", "registrerad", "ej_intressant"] as const;
export type ScbStatus = (typeof SCB_STATUSES)[number];
export const SCB_STATUS_LABELS: Record<ScbStatus, string> = {
  ny: "Ny",
  kontaktad: "Kontaktad",
  registrerad: "Registrerad",
  ej_intressant: "Ej intressant",
};

const clean = (v: unknown) => {
  const s = typeof v === "string" ? v.trim() : "";
  return s.length ? s : null;
};

export type ScbAe = {
  cfarNr: number;
  peOrgNr?: string;
  ben?: string;
  primarNaringsgren?: { naringsgren?: string };
  belagenhetsadress?: { kommun?: string; lan?: string; bGatuAdress?: string; bPostNr?: string; bPostOrt?: string };
  postAdress?: { gatuAdress?: string; postNr?: string; postOrt?: string };
  aeStat?: string | number;
  anstKl?: string | number;
  reklamSparrTyp?: number;
  telefonSparrTyp?: number;
  epostSparrTyp?: number;
};

/** Maps an SCB workplace to a stored row; returns null for workplaces that are not active. */
export function aeToRow(ae: ScbAe, companyNames: Map<string, string>) {
  if (String(ae.aeStat ?? "") !== "1" || !ae.cfarNr) return null;
  const b = ae.belagenhetsadress ?? {};
  const p = ae.postAdress ?? {};
  const org = clean(ae.peOrgNr);
  return {
    cfar_nr: ae.cfarNr,
    pe_org_nr: org,
    name: clean(ae.ben),
    company_name: org ? companyNames.get(org) ?? null : null,
    sni: clean(ae.primarNaringsgren?.naringsgren),
    street: clean(b.bGatuAdress) ?? clean(p.gatuAdress),
    post_nr: clean(b.bPostNr) ?? clean(p.postNr),
    city: clean(b.bPostOrt) ?? clean(p.postOrt),
    kommun: clean(b.kommun),
    lan: clean(b.lan),
    employees_class: ae.anstKl == null ? null : String(ae.anstKl),
    // SCB code 2 = has opted out (reklam/telefon/e-post).
    ad_blocked: ae.reklamSparrTyp === 2,
    phone_blocked: ae.telefonSparrTyp === 2,
    email_blocked: ae.epostSparrTyp === 2,
  };
}

/** Swedish org.nr display: SCB peOrgNr has a 2-digit prefix (16 = company). */
/** True when the number is a person's personnummer (enskild firma), never a legal-entity org.nr. */
export function isPersonalIdNumber(nr: string | null | undefined) {
  const all = (nr ?? "").replace(/\D/g, "");
  if (!all) return false;
  if (all.length === 12 && /^(19|20)/.test(all)) return true;
  const d = all.slice(-10);
  return d.length < 10 || d[2] === "0" || d[2] === "1";
}

/** Formats a legal-entity org.nr; personnummer (enskild firma) is never shown and returns "". */
export function formatOrgNr(peOrgNr: string | null) {
  if (!peOrgNr || isPersonalIdNumber(peOrgNr)) return "";
  const d = peOrgNr.replace(/\D/g, "").slice(-10);
  return `${d.slice(0, 6)}-${d.slice(6)}`;
}

/** Admin label: org.nr, or "Enskild firma" when the number is a personnummer. */
export function orgNrLabel(peOrgNr: string | null) {
  return peOrgNr && isPersonalIdNumber(peOrgNr) ? "Enskild firma" : formatOrgNr(peOrgNr);
}

/** Ställen som startade för mer än så här många dagar sedan räknas som ombildningar, inte nystartade. */
export const SCB_MAX_START_AGE_DAYS = 90;
/** True när SCB:s startdatum är äldre än gränsen (saknat datum räknas inte som gammalt). */
export function isOldStart(startDate: string | null | undefined, now = new Date()) {
  if (!startDate) return false;
  const t = Date.parse(startDate.slice(0, 10));
  return Number.isFinite(t) && now.getTime() - t > SCB_MAX_START_AGE_DAYS * 86400000;
}

// ---- Uppsökande mejl och Google-sökning (webbläsarsäkert) ----
export const SCB_SIGNUP_URL = "https://restaurangboken.se";
export const FOLLOWUP_AFTER_DAYS = 7;

/** Personlig startlänk: förifyller verksamhetens namn och adress på restaurangboken.se/start. */
export function scbStartUrl(token: string | null | undefined) {
  return token && /^[0-9a-f]{32}$/.test(token) ? `${SCB_SIGNUP_URL}/start?t=${token}` : SCB_SIGNUP_URL;
}

type MailRow = { contacted_at?: string | null; name: string | null; company_name: string | null; city: string | null; email?: string | null; invite_token?: string | null };
/** SCB lagrar ofta namn i versaler; gör dem läsbara men lämna blandad stil orörd. */
export function niceCase(v: string | null | undefined) {
  const s = (v ?? "").trim();
  if (!s || s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/(^|[\s\-/&(])(\p{L})/gu, (_m, p: string, l: string) => p + l.toUpperCase())
    .replace(/\b(Ab|Hb|Kb)\b/g, (w) => w.toUpperCase());
}
const placeName = (r: MailRow) => niceCase(r.name || r.company_name) || "er restaurang";
const cityName = (r: MailRow) => {
  const c = (r.city ?? "").trim();
  return c ? c.charAt(0).toUpperCase() + c.slice(1).toLowerCase() : "";
};

export function scbWelcomeEmail(r: MailRow) {
  const n = placeName(r);
  const city = cityName(r);
  return {
    subject: `Grattis till starten av ${n}!`,
    body: [
      "Hej!",
      "",
      `Stort grattis till ${n}! Riktigt roligt med en ny satsning${city ? ` i ${city}` : ""}.`,
      "",
      "Under en öppning är det full fart med menyer, leveranser och bemanning. Ett kort tips från mig är att få rutinerna för personalens tider på plats direkt från start.",
      "",
      "Skatteverket gör ofta rutinkontroller hos nystartade krogar, och det onödigaste som finns är anmärkningar för att någon glömt signera en papperslista vid dörren.",
      "",
      "Vi driver Restaurangboken.se, en svensk digital personalliggare anpassad för restauranger. Personalen scannar bara en QR-kod med mobilen för att stämpla in, och allt finns redo direkt i mobilen eller på en iPad vid en kontroll.",
      "",
      "I samma tjänst lägger ni schemat: planera passen, publicera dem direkt i personalens mobil och låt dem byta pass med varandra. Kvälls- och helgtimmar räknas ut automatiskt och underlaget kan exporteras till lönen.",
      "",
      "Dessutom ingår en digital egenkontroll för livsmedel. Personalen signerar dagens kontrollpunkter och temperaturer för kyl och frys i mobilen, avvikelser sparas och allt går att visa upp direkt när kommunens livsmedelsinspektör kommer på besök.",
      "",
      "Jag har förberett en sida för er med namn och adress så att ni kan kika:",
      scbStartUrl(r.invite_token),
      "",
      "Ni kan testa fritt i 30 dagar och se om det underlättar er vardag.",
      "",
      "Stort lycka till med öppningen!",
      "",
      ...outreachMediaLines("restaurangboken"),
      "Vänliga hälsningar,",
      "Thomas",
      "Restaurangboken.se",
      "info@restaurangboken.se", SENDER_LEGAL_LINE,
      "",
      "Vill ni inte ha fler tips från mig? Svara bara \"nej tack\" så stryker jag er direkt.",
    ].join("\n"),
  };
}

export function scbFollowupEmail(r: MailRow) {
  return withMailSender(scbFollowupEmailDraft(r), r.contacted_at ?? "unknown");
}
function scbFollowupEmailDraft(r: MailRow) {
  const n = placeName(r);
  return {
    subject: `Snabb fråga om personalliggare och egenkontroll för ${n}`,
    body: [
      "Hej!",
      "",
      `Hoppas uppstarten rullar på bra för er på ${n}!`,
      "",
      "Jag hör av mig kort för att se om ni har hunnit få rutinerna för personalliggaren och egenkontrollen på plats inför öppningen.",
      "",
      "Fyra funktioner som brukar uppskattas mycket vid nystart:",
      "– Egenkontrollen för livsmedel sköts i samma tjänst: kontrollpunkter och temperaturer för kyl och frys signeras i mobilen och finns sparade när kommunens livsmedelsinspektör kommer.",
      "– Schemat läggs direkt i tjänsten och publiceras i personalens mobil, där de också kan byta pass med varandra.",
      "– Ni kan scanna personalens körkort eller ID-kort direkt med mobilkameran för att lägga till dem.",
      "– Nya timanställda och inhoppare checkar in på sekunder via QR-koden utan att behöva ladda ner någon app.",
      "",
      "Er sida finns kvar här om ni vill kika:",
      scbStartUrl(r.invite_token),
      "",
      "Hör gärna av er om ni vill bolla något!",
      "",
      ...outreachMediaLines("restaurangboken"),
      "Vänliga hälsningar,",
      "Thomas",
      "Restaurangboken.se",
      "info@restaurangboken.se", SENDER_LEGAL_LINE,
      "",
      "Vill ni inte ha fler tips från mig? Svara bara \"nej tack\".",
    ].join("\n"),
  };
}

const RB_SIGN = ["Vänliga hälsningar,", "Thomas", "Restaurangboken.se", "info@restaurangboken.se", SENDER_LEGAL_LINE];
const RB_PARTS = [
  "– Personalliggare som möter Skatteverkets krav, med stämpling i mobilen eller på en gemensam surfplatta.",
  "– Schema i personalens mobil, passbyten och underlag för OB-timmar.",
  "– Egenkontroll för livsmedel med temperaturer, kontrollpunkter och avvikelser.",
];

/** Första mejlet till restauranger som redan är i drift (SCB:s startlista) – ingen gratulation till en nystart. */
export function scbExistingEmail(r: MailRow) {
  const n = placeName(r);
  return {
    subject: `Schema, stämpelklocka och egenkontroll för ${n}`,
    body: [
      "Hej!",
      "",
      `Med Restaurangboken samlar ni på ${n} personal och rutiner på ett ställe:`,
      "",
      ...RB_PARTS,
      "",
      "Ni väljer själva vilka delar ni använder. Ni kan testa fritt i 30 dagar, utan kort och utan bindningstid.",
      "",
      "Kom igång med ert namn och er adress redan ifyllda:",
      scbStartUrl(r.invite_token),
      "",
      ...outreachMediaLines("restaurangboken"),
      ...RB_SIGN,
      "",
      "Vill ni inte ha fler tips från mig? Svara bara \"nej tack\" så stryker jag er direkt.",
    ].join("\n"),
  };
}

export function scbExistingFollowupEmail(r: MailRow) {
  return withMailSender(scbExistingFollowupEmailDraft(r), r.contacted_at ?? "unknown");
}
function scbExistingFollowupEmailDraft(r: MailRow) {
  const n = placeName(r);
  return {
    subject: `Hann ni kika på Restaurangboken för ${n}?`,
    body: [
      "Hej igen!",
      "",
      `Jag hörde av mig för en tid sedan om Restaurangboken för ${n}. Hann ni titta på det?`,
      "",
      "Kort om vad som ingår: personalliggare med stämpling via QR-kod, schema som personalen ser i mobilen och digital egenkontroll för livsmedel. Ni väljer själva vilka delar ni använder.",
      "",
      "Sidan med ert namn och er adress ifyllda finns kvar:",
      scbStartUrl(r.invite_token),
      "",
      "Ni kan testa fritt i 30 dagar, utan kort och utan bindningstid. Hör gärna av er om ni har frågor!",
      "",
      ...outreachMediaLines("restaurangboken"),
      ...RB_SIGN,
      "",
      "Vill ni inte ha fler tips från mig? Svara bara \"nej tack\".",
    ].join("\n"),
  };
}

const escHtml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Outlook visar HTML utan angivet typsnitt i Times New Roman, så varje rad får typsnittet inline (det följer med när texten klistras in). */
export const MAIL_FONT_BASE = "font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;font-weight:normal";
export const MAIL_FONT = `${MAIL_FONT_BASE};color:#222222`;
/** HTML-version för urklipp: en rad per div (samma form som Gmail själv skriver), startlänken blir en kort klickbar rad. */
export function mailHtml(body: string, linkText = "Öppna er förberedda personalliggare") {
  const lines = body.replace(/\r\n?/g, "\n").split("\n").map((line) => {
    if (/^https:\/\/\S+$/.test(line)) return `<div style="${MAIL_FONT}"><a href="${escHtml(line)}" style="color:#1a5fb4">${escHtml(outreachMediaLinkLabel(line) ?? linkText)}</a></div>`;
    return `<div style="${MAIL_FONT}">${line ? escHtml(line) : "<br>"}</div>`;
  });
  return `<div style="${MAIL_FONT}">${lines.join("")}</div>`;
}

/** Radbrytningar som CRLF (%0D%0A) enligt mailto-standarden, annars slår vissa mejlappar ihop allt till ett stycke. */
export function mailtoHref(to: string | null | undefined, m: { subject: string; body: string }) {
  const body = m.body.replace(/\r?\n/g, "\r\n");
  return `mailto:${encodeURIComponent(to ?? "")}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(body)}`;
}

export const STUCK_AFTER_HOURS = 2;
export type FunnelRow = { invite_opened_at?: string | null; signup_started_at?: string | null; signed_in_at?: string | null; registered_at?: string | null; help_sent_at?: string | null };
export type StuckStage = "sidan" | "inloggning" | "sparande";
export const STUCK_LABELS: Record<StuckStage, string> = {
  sidan: "Fastnade på sidan",
  inloggning: "Fastnade vid inloggning",
  sparande: "Fastnade innan sparande",
};
/** Var besökaren stannade: senaste steget i tratten, äldre än STUCK_AFTER_HOURS och utan registrering. */
export function stuckStage(r: FunnelRow, now = new Date()): StuckStage | null {
  if (r.registered_at || !r.invite_opened_at) return null;
  const [stage, at] = r.signed_in_at ? ["sparande", r.signed_in_at] as const
    : r.signup_started_at ? ["inloggning", r.signup_started_at] as const
    : ["sidan", r.invite_opened_at] as const;
  return now.getTime() - new Date(at).getTime() >= STUCK_AFTER_HOURS * 3600000 ? stage : null;
}

export function scbHelpEmail(r: MailRow, stage: StuckStage) {
  return withMailSender(scbHelpEmailDraft(r, stage), r.contacted_at);
}
function scbHelpEmailDraft(r: MailRow, stage: StuckStage) {
  const n = placeName(r);
  const q = stage === "sidan" ? "Var det något du undrade över"
    : stage === "inloggning" ? "Strulade det något med inloggningen"
    : "Fastnade du när verksamheten skulle sparas";
  return {
    subject: `Kan jag hjälpa till med ${n}?`,
    body: [
      "Hej!",
      "",
      `Jag såg att du kikade på Restaurangboken för ${n}. ${q}?`,
      "",
      "Säg till så lägger jag gärna upp personalliggaren åt er, det tar bara några minuter. Schemat och egenkontrollen för livsmedel ingår i samma tjänst. Länken fungerar fortfarande:",
      scbStartUrl(r.invite_token),
      "",
      ...outreachMediaLines("restaurangboken"),
      "Vänliga hälsningar,",
      "Thomas",
      "Restaurangboken.se",
      "info@restaurangboken.se", SENDER_LEGAL_LINE,
    ].join("\n"),
  };
}

export function isFollowupDue(r: { contacted_at: string | null; followup_sent_at: string | null; status: string }, now = new Date()) {
  if (!r.contacted_at || r.followup_sent_at || r.status !== "kontaktad") return false;
  return now.getTime() - new Date(r.contacted_at).getTime() >= FOLLOWUP_AFTER_DAYS * 86400000;
}

/** Vyerna i listan över befintliga restauranger som mejlas för hand. */
export const EXISTING_VIEWS = ["ej_mejlade", "uppfoljning", "mejlade"] as const;
export type ExistingView = (typeof EXISTING_VIEWS)[number];
export const EXISTING_VIEW_LABELS: Record<ExistingView, string> = { ej_mejlade: "Ej mejlade", uppfoljning: "Dags för uppföljning", mejlade: "Mejlade" };
export const EXISTING_PAGE_SIZE = 50;

/**
 * Urvalet för listan över befintliga restauranger: bara ställen med e-post som får mejlas (ingen reklam- eller
 * e-postspärr, inte borttagna, inga enskilda firmor), uppdelat per vy. Samma regler som knapparna i listan följer.
 */
export function applyExistingListFilter<Q extends { eq: any; is: any; not: any; or: any; lte: any }>(q: Q, view: ExistingView, now = new Date()): Q {
  let out: any = q.eq("is_baseline", true).is("dismissed_at", null).eq("ad_blocked", false).eq("email_blocked", false).not("email", "is", null)
    // Personnummer (enskild firma) börjar på 19 eller 20 i SCB:s tolvsiffriga nummer; de kräver samtycke och mejlas inte.
    .or("pe_org_nr.is.null,and(pe_org_nr.not.like.19*,pe_org_nr.not.like.20*)");
  if (view === "ej_mejlade") out = out.eq("status", "ny").is("contacted_at", null);
  else if (view === "uppfoljning") {
    out = out.eq("status", "kontaktad").not("contacted_at", "is", null).is("followup_sent_at", null)
      .lte("contacted_at", new Date(now.getTime() - FOLLOWUP_AFTER_DAYS * 86400000).toISOString());
  } else out = out.not("contacted_at", "is", null);
  return out;
}

/** Söksträng för Google/Google Maps: namn + gatuadress + ort. */
export function scbSearchTerm(r: { name: string | null; company_name: string | null; street: string | null; city: string | null }) {
  return [r.name || r.company_name, r.street, r.city].filter(Boolean).join(", ");
}

/** Vilka nya rader som ska sökas på Google: saknar e-post, har ingen reklam-/e-postspärr och har inte redan sökts. */
export function needsGoogleLookup(r: { email: string | null; ad_blocked: boolean; email_blocked: boolean; name: string | null; company_name: string | null; google_checked_at?: string | null }) {
  return !r.email && !r.ad_blocked && !r.email_blocked && !r.google_checked_at && !!(r.name || r.company_name);
}

const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const EMAIL_SKIP = /(example\.|sentry|wixpress|noreply|no-reply|\.(png|jpe?g|gif|webp|svg)$)/i;
export function pickEmail(v: unknown): string | null {
  const list = Array.isArray(v) ? v : [];
  for (const e of list) {
    const s = typeof e === "string" ? e.trim().toLowerCase() : "";
    if (EMAIL_OK.test(s) && !EMAIL_SKIP.test(s)) return s;
  }
  return null;
}
export const isValidEmail = (s: string) => EMAIL_OK.test(s.trim());
