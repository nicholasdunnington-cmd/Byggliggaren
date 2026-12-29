import { outreachMediaLines, outreachMediaLinkLabel } from "./outreach-media";
import { withMailSender } from "./mail-sender-person";
/** Browser-safe: gemensam leadsök och uppföljning över alla leadslistor i superadmin. */
import { SENDER_LEGAL_LINE, greetingFirstName } from "./sender-identity";
import { MAIL_FONT_BASE, mailtoHref, niceCase, orgNrLabel, scbExistingEmail, scbExistingFollowupEmail, scbFollowupEmail, scbWelcomeEmail } from "./scb-restaurants";
import { workshopStartUrl, workshopWelcomeEmail } from "./scb-workshops";
import { permitEmail, permitFollowUpEmail } from "./permit-leads";
import { PM_SIGNUP_URL, pmPartnerEmail } from "./pm-leads";
import { accountingEmail } from "./accounting-leads";
import { tradeEmail, tradeLandingUrl, tradeWork } from "./trade-leads";
import { leadEmailDraft, SIGNUP_URL } from "./restaurant-leads";
import { tenderEmail, tenderFollowupEmail } from "./tender-awards";
import { ADDON_MAIL_LINE_SHORT } from "./construction-addon";
import { CRAFT_LINK_LABELS, craftEmail, craftFollowupEmail, craftVariant, legacyCraftEmail } from "./craft-leads";
import { swedishCalendar } from "./restaurant-ob";

/** Uppföljningen dyker upp så här många dagar efter första mejlet – samma för alla listor. */
export const LEAD_FOLLOWUP_DAYS = 7;

type SourceDef = {
  label: string; brand: "Byggliggaren" | "Restaurangboken" | "Båda" | "Entreprenadkoll"; table: string; idCol: string; path: string;
  contactedCol: string; followupCol: string | null; searchCols: string[]; blockCols: string[]; stage?: string; select: string;
  /** Kolumnvärden som avgränsar listan när två listor delar tabell. */
  match?: Record<string, boolean>;
};
export const LEAD_SOURCES = {
  restaurang: {
    label: "Nya restauranger (SCB)", brand: "Restaurangboken", table: "scb_establishments", idCol: "cfar_nr", path: "/admin/nya-restauranger",
    contactedCol: "contacted_at", followupCol: "followup_sent_at", searchCols: ["name", "company_name", "email", "city", "pe_org_nr"], blockCols: ["email_blocked", "ad_blocked"],
    select: "cfar_nr,name,company_name,pe_org_nr,email,phone,city,status,contacted_at,followup_sent_at,invite_token,email_blocked,ad_blocked,is_baseline",
    match: { is_baseline: false },
  },
  restaurang_befintlig: {
    label: "Befintliga restauranger (SCB)", brand: "Restaurangboken", table: "scb_establishments", idCol: "cfar_nr", path: "/admin/nya-restauranger",
    contactedCol: "contacted_at", followupCol: "followup_sent_at", searchCols: ["name", "company_name", "email", "city", "pe_org_nr"], blockCols: ["email_blocked", "ad_blocked"],
    select: "cfar_nr,name,company_name,pe_org_nr,email,phone,city,status,contacted_at,followup_sent_at,invite_token,email_blocked,ad_blocked,is_baseline",
    match: { is_baseline: true },
  },
  restaurang_maps: {
    label: "Restaurangleads (Google Maps)", brand: "Restaurangboken", table: "restaurant_leads", idCol: "id", path: "/admin/restaurangleads",
    contactedCol: "contacted_at", followupCol: "followup_sent_at", searchCols: ["name", "email", "city"], blockCols: [],
    select: "id,name,email,phone,city,status,contacted_at,followup_sent_at",
  },
  verkstad: {
    label: "Nya verkstäder (SCB)", brand: "Byggliggaren", table: "scb_workshops", idCol: "cfar_nr", path: "/admin/nya-verkstader",
    contactedCol: "contacted_at", followupCol: "followup_sent_at", searchCols: ["name", "company_name", "email", "city", "pe_org_nr"], blockCols: ["email_blocked", "ad_blocked"],
    select: "cfar_nr,name,company_name,pe_org_nr,email,phone,city,status,contacted_at,followup_sent_at,invite_token,email_blocked,ad_blocked",
  },
  bygglov: {
    label: "Bygglov", brand: "Byggliggaren", table: "building_permits", idCol: "id", path: "/admin/bygglov", stage: "klar",
    contactedCol: "contacted_at", followupCol: "followed_up_at", searchCols: ["fastighet", "owner_name", "email", "kommun", "org_nr"], blockCols: [],
    select: "id,fastighet,kommun,title,owner_name,org_nr,email,phone,status,contacted_at,followed_up_at,invite_token",
  },
  konsult: {
    label: "KA & projektledare", brand: "Byggliggaren", table: "pm_leads", idCol: "id", path: "/admin/projektledare",
    contactedCol: "contacted_at", followupCol: "followup_sent_at", searchCols: ["name", "company_name", "email", "city", "org_nr"], blockCols: ["email_blocked"],
    select: "id,name,company_name,org_nr,email,phone,city,role,status,contacted_at,followup_sent_at,email_blocked",
  },
  redovisning: {
    label: "Redovisningsbyråer", brand: "Båda", table: "accounting_leads", idCol: "id", path: "/admin/redovisningsbyraer",
    contactedCol: "contacted_at", followupCol: "followup_sent_at", searchCols: ["name", "company_name", "email", "city", "org_nr"], blockCols: ["email_blocked"],
    select: "id,name,company_name,org_nr,email,phone,city,sni,status,contacted_at,followup_sent_at,email_blocked",
  },
  entreprenor: {
    label: "Tak, fasad & mark", brand: "Byggliggaren", table: "trade_leads", idCol: "id", path: "/admin/entreprenorer",
    contactedCol: "contacted_at", followupCol: "followup_sent_at", searchCols: ["name", "company_name", "email", "city", "org_nr"], blockCols: ["email_blocked"],
    select: "id,name,company_name,org_nr,email,phone,city,sni,status,contacted_at,followup_sent_at,email_blocked",
  },
  upphandling: {
    label: "Tilldelade upphandlingar", brand: "Byggliggaren", table: "tender_awards", idCol: "id", path: "/admin/upphandlingar",
    contactedCol: "contacted_at", followupCol: "followup_sent_at", searchCols: ["name", "title", "buyer", "email", "city", "org_nr"], blockCols: ["email_blocked"],
    select: "id,name,title,buyer,org_nr,email,city,status,contacted_at,followup_sent_at,email_blocked,invite_token",
  },
  hantverkare: {
    label: "Små hantverksbolag (Entreprenadkoll)", brand: "Entreprenadkoll", table: "craft_leads", idCol: "id", path: "/admin/hantverkare",
    contactedCol: "contacted_at", followupCol: "followup_sent_at", searchCols: ["name", "company_name", "email", "city", "org_nr"], blockCols: ["email_blocked"],
    select: "id,name,company_name,org_nr,email,phone,city,sni,status,contacted_at,followup_sent_at,email_blocked,outreach_variant",
  },
  foretag: {
    label: "Företagssök (Mailaktivitet)", brand: "Byggliggaren", table: "company_leads", idCol: "id", path: "/admin/emails",
    contactedCol: "last_emailed_at", followupCol: null, searchCols: ["company_name", "email", "city"], blockCols: [],
    select: "id,company_name,email,phone,city,status,last_emailed_at",
  },
} satisfies Record<string, SourceDef>;
export type LeadSource = keyof typeof LEAD_SOURCES;
export const LEAD_SOURCE_KEYS = Object.keys(LEAD_SOURCES) as LeadSource[];
/** Listans avgränsning inom en delad tabell; tom för listor med egen tabell. */
export const sourceMatch = (source: LeadSource): Record<string, boolean> => (LEAD_SOURCES[source] as SourceDef).match ?? {};
/** Listor med ett känt ursprungsmejl; företagssöken skickades via mejlmallar och följs upp där. */
/** Listor där ett föreslaget lead kan tas bort med krysset (kolumnen dismissed_at); företagssöken har egen radering. */
export type DismissableLeadSource = Exclude<LeadSource, "foretag">;
export const isDismissable = (s: LeadSource): s is DismissableLeadSource => s !== "foretag";
export const FOLLOWUP_SOURCE_KEYS = LEAD_SOURCE_KEYS.filter((k) => LEAD_SOURCES[k].followupCol);

const STATUS_LABELS: Record<string, string> = {
  ny: "Ny", new: "Ny", kontaktad: "Kontaktad", contacted: "Kontaktad", intresserad: "Intresserad", registrerad: "Registrerad",
  ej_intressant: "Ej intressant", nej_tack: "Nej tack", avregistrerad: "Avregistrerad",
};
export const statusLabel = (s: string | null | undefined) => STATUS_LABELS[s ?? ""] ?? s ?? "";

type Raw = Record<string, any>;
export type LeadItem = {
  source: LeadSource; id: string; name: string; company: string; orgLabel: string; email: string | null; phone: string | null;
  city: string; status: string; contactedAt: string | null; followupAt: string | null; raw: Raw;
};

export function toLeadItem(source: LeadSource, raw: Raw): LeadItem {
  const def: SourceDef = LEAD_SOURCES[source];
  const permit = source === "bygglov";
  const org = raw.pe_org_nr ?? raw.org_nr ?? null;
  return {
    source, raw,
    id: String(raw[def.idCol]),
    name: permit ? niceCase(raw.fastighet) : niceCase(raw.name ?? raw.company_name) || "Okänt namn",
    company: permit ? niceCase(raw.owner_name) : raw.company_name && raw.company_name !== raw.name ? niceCase(raw.company_name) : "",
    orgLabel: org ? orgNrLabel(org) : "",
    email: raw.email ?? null, phone: raw.phone ?? null,
    city: niceCase(permit ? raw.kommun : raw.city),
    status: raw.status ?? "",
    contactedAt: raw[def.contactedCol] ?? null,
    followupAt: def.followupCol ? raw[def.followupCol] ?? null : null,
  };
}

/** Hantverkarlistan följs upp sju vardagar efter första mejlet (helger och röda dagar räknas inte); samma regel finns i databasen (add_swedish_workdays). */
export const CRAFT_FOLLOWUP_WORKDAYS = 7;
const stockholmDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" });
export function addSwedishWorkdays(date: string, n: number) {
  let d = date;
  for (let left = n; left > 0;) {
    d = new Date(Date.parse(`${d}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
    const cal = swedishCalendar(Number(d.slice(0, 4)));
    if (![0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay()) && !cal.holidays.has(d) && !cal.eves.has(d)) left--;
  }
  return d;
}

const BLOCKED = (r: Raw) => r.email_blocked === true || r.ad_blocked === true;
/** Kontaktad minst LEAD_FOLLOWUP_DAYS dagar sedan, har e-post, ingen spärr och ingen uppföljning skickad. */
export function isLeadFollowupDue(item: LeadItem, now = new Date()) {
  if (!LEAD_SOURCES[item.source].followupCol || item.status !== "kontaktad" || !item.email || !item.contactedAt || item.followupAt || BLOCKED(item.raw)) return false;
  if (item.source === "hantverkare") return stockholmDay.format(now) >= addSwedishWorkdays(stockholmDay.format(new Date(item.contactedAt)), CRAFT_FOLLOWUP_WORKDAYS);
  return now.getTime() - new Date(item.contactedAt).getTime() >= LEAD_FOLLOWUP_DAYS * 86400000;
}
export const followupCutoff = (now = new Date()) => new Date(now.getTime() - LEAD_FOLLOWUP_DAYS * 86400000).toISOString();

const dateFmt = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Stockholm" });
export const swedishDate = (iso: string) => dateFmt.format(new Date(iso));
const dayFmt = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", timeZone: "Europe/Stockholm" });
const when = (iso: string | null) => (iso ? `den ${dayFmt.format(new Date(iso))}` : "nyligen");

type Mail = { subject: string; body: string };
const BYGG_SIGN = ["Vänliga hälsningar,", "Thomas", "Byggliggaren", "info@byggliggaren.com", SENDER_LEGAL_LINE, "", "Vill ni inte ha fler mejl från mig? Svara bara \"nej tack\" så stryker jag er direkt."];

/** Det första mejlet, återskapat med samma mall som när det skickades. */
export function originalEmail(item: LeadItem): Mail {
  return withMailSender(originalEmailDraft(item), item.contactedAt);
}
function originalEmailDraft(item: LeadItem): Mail {
  const r = item.raw;
  switch (item.source) {
    case "restaurang": return scbWelcomeEmail(r as any);
    case "restaurang_befintlig": return scbExistingEmail(r as any);
    case "restaurang_maps": return leadEmailDraft({ name: r.name ?? "" });
    case "verkstad": return workshopWelcomeEmail(r as any);
    case "bygglov": return permitEmail(r as any);
    case "konsult": return pmPartnerEmail(r as any);
    case "redovisning": return accountingEmail(r as any);
    case "entreprenor": return tradeEmail(r as any);
    case "upphandling": return tenderEmail(r as any);
    case "hantverkare": {
      const variant = craftVariant(r.outreach_variant);
      return !variant && item.contactedAt ? legacyCraftEmail(r as any) : craftEmail(r as any, variant ?? "A");
    }
    default: return { subject: "", body: "" };
  }
}

/** Uppföljningsmejlet utan citat. Inga erbjudanden till bygg, konsulter, entreprenörer eller byråer. */
export function followupEmail(item: LeadItem): Mail {
  return withMailSender(followupEmailDraft(item), item.contactedAt ?? "unknown");
}
function followupEmailDraft(item: LeadItem): Mail {
  const r = item.raw;
  const sent = when(item.contactedAt);
  switch (item.source) {
    case "restaurang": return scbFollowupEmail(r as any);
    case "restaurang_befintlig": return scbExistingFollowupEmail(r as any);
    case "bygglov": return permitFollowUpEmail(r as any);
    case "restaurang_maps": return {
      subject: `Personalliggare och egenkontroll för ${item.name} – en kort uppföljning`,
      body: [
        "Hej igen!", "",
        `Jag hörde av mig ${sent} om Restaurangboken för ${item.name}. Hann ni kika på det?`, "",
        "Personalen stämplar in och ut med mobilen via en QR-kod, och liggaren finns redo direkt vid en kontroll från Skatteverket.", "",
        "I samma tjänst ingår schemat och en digital egenkontroll för livsmedel: dagens kontrollpunkter och temperaturer för kyl och frys signeras i mobilen och kan visas upp när kommunens livsmedelsinspektör kommer.", "",
        "Här kommer ni igång:", SIGNUP_URL, "",
        "Första månaden är gratis. Hör gärna av er om ni har frågor!", "",
        ...outreachMediaLines("restaurangboken"),
        "Vänliga hälsningar,", "Thomas", "Restaurangboken.se", "info@restaurangboken.se", SENDER_LEGAL_LINE, "",
        "Vill ni inte ha fler tips från mig? Svara bara \"nej tack\".",
      ].join("\n"),
    };
    case "verkstad": return {
      subject: `Hann ni kika på personalliggaren för ${item.name}?`,
      body: [
        "Hej igen!", "",
        `Jag hörde av mig ${sent} om personalliggare för ${item.name}. Hann ni titta på det?`, "",
        "Sidan jag förberedde med era uppgifter finns kvar:", workshopStartUrl(r.invite_token), "",
        "Första månaden är kostnadsfri, därefter 299 kr/mån exkl. moms utan bindningstid.", "",
        "Hör gärna av er om ni har frågor!", "",
        ...outreachMediaLines("byggliggaren"),
        ...BYGG_SIGN,
      ].join("\n"),
    };
    case "konsult": {
      const first = r.role === "konsultbolag" ? "" : greetingFirstName(r.name);
      return {
        subject: "Personalliggare i era projekt – en kort uppföljning",
        body: [
          `Hej${first ? ` ${first}` : ""}!`, "",
          `Jag hörde av mig ${sent} om personalliggare för byggherrar. Har ni något projekt på gång där det skulle passa?`, "",
          "Byggherren lägger upp projektet och bjuder in er som administratör, så ser ni vilka som är incheckade inför era platsbesök.", "",
          "Kort sammanfattning för byggherren:", PM_SIGNUP_URL, "",
          "Ett kort svar räcker, så vet jag om jag ska höra av mig igen.", "",
          ...outreachMediaLines("byggliggaren"),
          ...BYGG_SIGN,
        ].join("\n"),
      };
    }
    case "redovisning": return {
      subject: "Kort uppföljning – personalliggare hos era kunder",
      body: [
        "Hej igen!", "",
        `Jag hörde av mig ${sent} med en fråga till er på ${String(r.name ?? "").trim()}: ser ni ett behov av digital personalliggare hos era kunder inom bygg, restaurang, café eller fordonsservice?`, "",
        "Ett kort svar räcker, även ett nej hjälper mig att förstå behovet.", "",
        ...outreachMediaLines("byggliggaren"), ...outreachMediaLines("restaurangboken"),
        "Vänliga hälsningar,", "Thomas", "Byggliggaren och Restaurangboken", "info@byggliggaren.com", SENDER_LEGAL_LINE, "",
        "Vill ni inte ha fler mejl från mig? Svara bara \"nej tack\" så stryker jag er direkt.",
      ].join("\n"),
    };
    case "upphandling": {
      const m = tenderFollowupEmail(r as any, sent);
      return { subject: m.subject, body: [m.body, "", ...BYGG_SIGN].join("\n") };
    }
    case "hantverkare": return craftFollowupEmail(r as any, sent);
    case "entreprenor": {
      const work = tradeWork(r.sni);
      return {
        subject: work === "entreprenader" ? "Något projekt på gång?" : `Något ${work.replace(/^tak- och plåtjobb$/, "tak- eller plåtjobb")} på gång?`,
        body: [
          "Hej igen!", "",
          `Jag hörde av mig ${sent} om personalliggare för era ${work}. Har ni något jobb på gång där det behövs?`, "",
          "Ni lägger upp projektet, skriver ut QR-koden och sätter upp den på plats. Sedan checkar alla in med sin egen mobil, även underentreprenörerna.", "",
          "Så fungerar det för er bransch:", tradeLandingUrl(r.sni), "",
          "Det kostar 299 kr/mån exkl. moms per projekt, utan bindningstid.", "",
          ADDON_MAIL_LINE_SHORT, "",
          ...outreachMediaLines("byggliggaren"),
          ...BYGG_SIGN,
        ].join("\n"),
      };
    }
    default: return { subject: "", body: "" };
  }
}

export const ORIGINAL_DIVIDER = "-------- Ursprungligt meddelande --------";
/** Uppföljningen med ursprungsmejlet citerat längst ner, som ett vanligt svar i mejlappen. */
export function followupWithOriginal(item: LeadItem): Mail & { followup: string; original: Mail } {
  const f = followupEmail(item);
  const o = originalEmail(item);
  const head = [ORIGINAL_DIVIDER, item.contactedAt ? `Datum: ${swedishDate(item.contactedAt)}` : null, item.email ? `Till: ${item.email}` : null, `Ämne: ${o.subject}`].filter(Boolean);
  const quoted = o.body.split("\n").map((l) => (l ? `> ${l}` : ">"));
  return { subject: f.subject, followup: f.body, original: o, body: [f.body, "", "", ...head, "", ...quoted].join("\n") };
}

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const linkText = (url: string) => outreachMediaLinkLabel(url) ?? CRAFT_LINK_LABELS[url] ?? (/[?&]t=/.test(url) ? "Öppna sidan jag förberett åt er" : url.replace(/^https?:\/\//, "").replace(/\?.*$/, ""));
/** Varje rad får typsnitt och färg inline – Outlook visar annars Times New Roman när texten klistrats in. */
const htmlLines = (text: string, color = "#222222") => {
  const st = `${MAIL_FONT_BASE};color:${color}`;
  return text.split("\n").map((line) =>
    /^https:\/\/\S+$/.test(line) ? `<div style="${st}"><a href="${esc(line)}" style="color:#1a5fb4">${esc(linkText(line))}</a></div>` : `<div style="${st}">${line ? esc(line) : "<br>"}</div>`).join("");
};

/** HTML-versionen av ett första-mejl (schemalagda utskick): samma typsnitt och korta klickbara länkar som i urklippet. */
export const leadMailHtml = (body: string) => `<div style="${MAIL_FONT_BASE};color:#222222">${htmlLines(body.replace(/\r\n?/g, "\n"))}</div>`;

/** HTML för urklipp: klickbara korta länkar och ursprungsmejlet som citat. Arial utan fetstil. */
export function followupHtml(item: LeadItem) {
  const m = followupWithOriginal(item);
  const head = [ORIGINAL_DIVIDER, item.contactedAt ? `Datum: ${swedishDate(item.contactedAt)}` : "", item.email ? `Till: ${item.email}` : "", `Ämne: ${m.original.subject}`].filter(Boolean).join("\n");
  const br = `<div style="${MAIL_FONT_BASE}"><br></div>`;
  return `<div style="${MAIL_FONT_BASE};color:#222222">${htmlLines(m.followup)}${br}${br}`
    + `${htmlLines(head, "#555555")}${br}`
    + `<blockquote style="margin:0 0 0 4px;padding-left:12px;border-left:2px solid #cccccc">${htmlLines(m.original.body, "#555555")}</blockquote></div>`;
}

export const followupMailto = (item: LeadItem) => mailtoHref(item.email, followupWithOriginal(item));

/** Söktext säkert inbakad i en PostgREST or()-fråga: inga kommatecken, parenteser, wildcard-tecken eller backslash. */
export function cleanLeadQuery(q: string) {
  return q.replace(/[%_*,()\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}
export function leadSearchFilter(source: LeadSource, q: string) {
  const term = cleanLeadQuery(q);
  if (term.length < 2) return null;
  const digits = term.replace(/\D/g, "");
  const def: SourceDef = LEAD_SOURCES[source];
  return def.searchCols.map((c) => {
    const isOrg = c === "org_nr" || c === "pe_org_nr";
    if (isOrg) return digits.length >= 4 ? `${c}.ilike.%${digits}%` : null;
    return `${c}.ilike.%${term}%`;
  }).filter(Boolean).join(",");
}
