import { outreachMediaLines } from "./outreach-media";
/** Browser-safe helpers for new vehicle workshops from SCB (Byggliggaren leads). */
import { SENDER_LEGAL_LINE } from "./sender-identity";
import { niceCase } from "./scb-restaurants";

/** SNI 2025 (SCB bytte 2025: fordonsservice flyttade från 45.20 till 95.3). */
export const WORKSHOP_SNI_CODES = {
  "95311": "Bilverkstad",
  "95312": "Plåt och lack",
  "95313": "Däck och fordonsservice",
  "95320": "MC-verkstad",
} as const;
export type WorkshopSni = keyof typeof WORKSHOP_SNI_CODES;
export const WORKSHOP_NEWEST_LIMIT = 50;
export const WORKSHOP_SIGNUP_URL = "https://byggliggaren.com";

export function workshopStartUrl(token: string | null | undefined) {
  return token && /^[0-9a-f]{32}$/.test(token) ? `${WORKSHOP_SIGNUP_URL}/verkstad-start?t=${token}` : `${WORKSHOP_SIGNUP_URL}/personalliggare-for/fordonsservice`;
}

/** Newest first: start date, then the higher (later issued) CFAR number. */
export function sortNewestWorkshops<T extends { cfar_nr: number; start_date: string | null }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => (b.start_date ?? "").localeCompare(a.start_date ?? "") || b.cfar_nr - a.cfar_nr);
}

type MailRow = { name: string | null; company_name: string | null; city: string | null; invite_token?: string | null };
export function workshopWelcomeEmail(r: MailRow) {
  const n = niceCase(r.name || r.company_name) || "er verkstad";
  const c = (r.city ?? "").trim();
  const city = c ? c.charAt(0).toUpperCase() + c.slice(1).toLowerCase() : "";
  return {
    subject: `Grattis till starten av ${n}!`,
    body: [
      "Hej!",
      "",
      `Stort grattis till ${n}! Kul med en ny verkstad${city ? ` i ${city}` : ""}.`,
      "",
      "Ett kort tips från mig: fordonsservice omfattas av Skatteverkets krav på personalliggare så fort ni har anställda eller inhyrd hjälp i verkstaden, och kontrollerna sker oanmält.",
      "",
      "Vi driver Byggliggaren, en svensk digital personalliggare. Mekanikerna checkar in med mobilen via en QR-kod vid porten, och liggaren finns redo att visa direkt vid en kontroll.",
      "",
      "Jag har förberett en sida för er med namn och adress:",
      workshopStartUrl(r.invite_token),
      "",
      "Ni kan testa kostnadsfritt första månaden, därefter 299 kr/mån exkl. moms utan bindningstid.",
      "",
      "Lycka till med starten!",
      "",
      ...outreachMediaLines("byggliggaren"),
      "Vänliga hälsningar,",
      "Nicholas",
      "Byggliggaren",
      "info@byggliggaren.com", SENDER_LEGAL_LINE,
      "",
      "Vill ni inte ha fler tips från mig? Svara bara \"nej tack\" så stryker jag er direkt.",
    ].join("\n"),
  };
}
