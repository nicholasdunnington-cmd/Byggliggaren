import { outreachMediaLines } from "./outreach-media";
/** Browser-safe helpers for tilldelade offentliga byggupphandlingar (TED) – Byggliggaren. */
import { SENDER_LEGAL_LINE } from "./sender-identity";
import { ADDON_MAIL_LINE, ADDON_MAIL_LINE_SHORT } from "./construction-addon";

/** Över detta belopp (kr) tas kontraktet inte med: storbolag och ramavtal har redan egna system. */
export const TENDER_MAX_VALUE_SEK = 15_000_000;
/** Hur många dagar bakåt den automatiska hämtningen tittar. */
export const TENDER_LOOKBACK_DAYS = 14;
export const TENDER_PAGE_SIZE = 50;
export const TENDER_SIGNUP_URL = "https://byggliggaren.com/personalliggare-bygg";
/** Personlig startlänk: projektet förberett med vinnaren som huvudentreprenör. */
export function tenderStartUrl(token: string | null | undefined) {
  return token && /^[0-9a-f]{32}$/.test(token) ? `https://byggliggaren.com/upphandling-start?t=${token}` : TENDER_SIGNUP_URL;
}

/** Upphandlingar som föreskriver ID06 sorteras bort. */
export function mentionsId06(...texts: (string | null | undefined)[]) {
  return texts.some((t) => !!t && /\bid[\s-]?06\b/i.test(t));
}

/** Konsult-, utrednings-, uthyrnings- och liknande uppdrag i titeln – inga byggen på plats. */
const NOT_BUILD_TITLE = /konsult|byggledning|projektledning|projekteringsuppdrag|arkitekt|besiktning|utredning|förstudie|rådgivning|kontrollansvarig|byggherrestöd|uthyrning|hyresmodul|leasing/i;

/** Byggentreprenad: kontraktstypen är "works", huvudkoden är CPV 45 (ej 455 maskinuthyrning) och titeln är inget konsultuppdrag. */
export function isConstructionWork(a: { title: string; nature?: string[]; mainCpv?: string[] }) {
  if (a.nature?.length && !a.nature.includes("works")) return false;
  if (a.mainCpv?.length && !a.mainCpv.some((c) => c.startsWith("45") && !c.startsWith("455"))) return false;
  return !NOT_BUILD_TITLE.test(a.title);
}

export type TenderSkip = "value" | "id06" | "ej_bygg";
/** Varför en tilldelning sorteras bort, eller null om den tas med (okänt belopp tas med). */
export function tenderSkipReason(a: { value: number | null; texts: (string | null | undefined)[]; title?: string; nature?: string[]; mainCpv?: string[] }): TenderSkip | null {
  if (a.value != null && a.value > TENDER_MAX_VALUE_SEK) return "value";
  if (mentionsId06(...a.texts)) return "id06";
  if (a.title != null && !isConstructionWork({ ...a, title: a.title })) return "ej_bygg";
  return null;
}
export const isTenderAllowed = (a: Parameters<typeof tenderSkipReason>[0]) => tenderSkipReason(a) === null;

/** TED-titlar börjar med "Sverige – Kategori – Projekt"; behåll projektdelen. */
export function cleanTenderTitle(t: string) {
  const parts = t.split(" – ").map((s) => s.trim()).filter(Boolean);
  return (parts.length >= 3 ? parts.slice(2).join(" – ") : parts.at(-1) ?? t).trim();
}

export function formatSek(v: number | null | undefined) {
  if (v == null) return "Belopp okänt";
  return v >= 1_000_000 ? `${(v / 1_000_000).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} Mkr` : `${Math.round(v / 1000)} tkr`;
}

type MailRow = { title: string; buyer?: string | null; name: string; invite_token?: string | null };
export function tenderEmail(r: MailRow) {
  const project = r.title.trim();
  const buyer = r.buyer?.trim();
  return {
    subject: `Tilldelningen av ${project} – personalliggare inför byggstarten`,
    body: [
      "Hej!",
      "",
      `Grattis till tilldelningen av ${project}${buyer ? ` från ${buyer}` : ""}!`,
      "",
      "Inför etablering och byggstart vill jag tipsa om personalliggaren: när arbetet drar igång ska byggarbetsplatsen anmälas till Skatteverket, och det ska finnas en elektronisk personalliggare från första dagen (gäller byggen över fyra prisbasbelopp).",
      "",
      "Byggliggaren är en svensk digital personalliggare som möter Skatteverkets krav. Ni sätter upp en QR-kod på bygget och alla, även underentreprenörerna, checkar in med sin egen mobil på 22 språk. Ingen hårdvara att beställa, och ni ser direkt vilka som är på plats.",
      "",
      `Jag har förberett projektet ${project} åt ${r.name.trim()} – logga in så är uppgifterna redan ifyllda:`,
      tenderStartUrl(r.invite_token),
      "",
      "Det kostar 299 kr/mån exkl. moms per projekt, utan bindningstid.",
      "",
      ADDON_MAIL_LINE,
      "",
      ...outreachMediaLines("byggliggaren"),
      "Vänliga hälsningar,",
      "Nicholas",
      "Byggliggaren",
      "info@byggliggaren.com", SENDER_LEGAL_LINE,
      "",
      "Vill ni inte ha fler mejl från mig? Svara bara \"nej tack\" så stryker jag er direkt.",
    ].join("\n"),
  };
}

export function tenderFollowupEmail(r: MailRow, sent: string) {
  const project = r.title.trim();
  return {
    subject: `Byggstart för ${project}?`,
    body: [
      "Hej igen!",
      "",
      `Jag hörde av mig ${sent} om personalliggare för ${project}. Närmar sig byggstarten?`,
      "",
      "Ni lägger upp projektet, skriver ut QR-koden och sätter upp den på plats. Sedan checkar alla in med sin egen mobil.",
      "",
      "Projektet ligger kvar förberett hos oss:",
      tenderStartUrl(r.invite_token),
      "",
      "Det kostar 299 kr/mån exkl. moms per projekt, utan bindningstid.",
      "",
      ADDON_MAIL_LINE_SHORT,
      "",
      ...outreachMediaLines("byggliggaren"),
    ].join("\n"),
  };
}
