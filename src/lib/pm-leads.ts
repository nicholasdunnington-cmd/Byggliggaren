import { outreachMediaLines } from "./outreach-media";
/** Browser-safe helpers for KA/byggledare/projektledare leads (Byggliggaren). */
import { SENDER_LEGAL_LINE, greetingFirstName } from "./sender-identity";
import { ADDON_MAIL_LINE } from "./construction-addon";
export const PM_ROLES = { konsultbolag: "Byggkonsultbolag", ka: "Kontrollansvarig (KA)", byggledare: "Byggledare", projektledare: "Projektledare", besiktning: "Besiktningsman" } as const;
export type PmRole = keyof typeof PM_ROLES;
export const PM_SOURCES = { rise: "RISE-registret", kiwa: "Kiwa-registret", boverket: "Boverket", sbr: "SBR", scb: "SCB (teknisk konsult)", manuell: "Manuell" } as const;
export type PmSource = keyof typeof PM_SOURCES;
/** SCB-branscher som driver byggprojekt åt beställare. */
export const PM_SCB_CODES = {
  "71121": "Bygg- och anläggningsteknisk konsult",
  "71124": "Energi-, miljö- och VVS-konsult",
  "71129": "Övrig teknisk konsult",
  "68320": "Fastighetsförvaltning på uppdrag",
} as const;
export type PmScbCode = keyof typeof PM_SCB_CODES;
export const PM_ENRICH_BATCH = 60;
export const PM_PAGE_SIZE = 50;

export const LAN_NAMES: Record<string, string> = {
  "01": "Stockholm", "03": "Uppsala", "04": "Södermanland", "05": "Östergötland", "06": "Jönköping", "07": "Kronoberg",
  "08": "Kalmar", "09": "Gotland", "10": "Blekinge", "12": "Skåne", "13": "Halland", "14": "Västra Götaland",
  "17": "Värmland", "18": "Örebro", "19": "Västmanland", "20": "Dalarna", "21": "Gävleborg", "22": "Västernorrland",
  "23": "Jämtland", "24": "Västerbotten", "25": "Norrbotten",
};
/** SCB:s storleksklass (anstKl) som läsbar text. */
export const EMPLOYEE_CLASSES: Record<number, string> = {
  1: "0 anställda", 2: "1–4 anställda", 3: "5–9 anställda", 4: "10–19 anställda", 5: "20–49 anställda",
  6: "50–99 anställda", 7: "100–199 anställda", 8: "200–499 anställda", 9: "500+ anställda", 10: "500+ anställda", 11: "500+ anställda", 12: "500+ anställda",
};
/** Högsta tillåtna storleksklass för bolaget (6 = 50–99 anställda), dvs. max 100 anställda. */
export const PM_MAX_COMPANY_CLASS = 6;
/** Bolagets (juridiska enhetens) storleksklass måste vara känd och högst 50–99 anställda. */
export function isPmCompanySizeAllowed(cls: number | string | null | undefined) {
  const n = Number(cls);
  return cls != null && Number.isFinite(n) && n >= 1 && n <= PM_MAX_COMPANY_CLASS;
}
export const PM_SIGNUP_URL = "https://byggliggaren.com/fastighetsbolag";

type MailRow = { name: string; company_name?: string | null; role: string };
export function pmPartnerEmail(r: MailRow) {
  const first = r.role === "konsultbolag" ? "" : greetingFirstName(r.name);
  const ka = r.role === "ka";
  return {
    subject: ka ? "Tips till era kontrollplaner – personalliggare för byggherren" : "Tips till era byggen – personalliggare för byggherren",
    body: [
      `Hej${first ? ` ${first}` : ""}!`,
      "",
      ka
        ? "Jag hör av mig eftersom ni som kontrollansvarig ofta möter byggherrar, inte minst bostadsrättsföreningar, som inte känner till att byggarbetsplatsen ska anmälas och att en personalliggare krävs när projektet överstiger fyra prisbasbelopp."
        : "Jag hör av mig eftersom ni som bygg- och projektledare ofta driver projekt åt byggherrar, inte minst bostadsrättsföreningar, där kravet på personalliggare lätt glöms bort.",
      "",
      "Vi driver Byggliggaren, en svensk digital personalliggare som möter Skatteverkets krav. Hantverkarna checkar in med mobilen via en QR-kod på bygget, utan extra hårdvara, och liggaren kan visas direkt vid en kontroll.",
      "",
      "Ni kan bjudas in som administratör på projektet och se vilka som är incheckade inför era platsbesök. Det är också en enkel rad att lägga in i förfrågningsunderlaget.",
      "",
      "Här finns en kort sammanfattning för byggherren:",
      PM_SIGNUP_URL,
      "",
      "Priset är 299 kr/mån exkl. moms per projekt, utan bindningstid.",
      "",
      ADDON_MAIL_LINE,
      "",
      "Hör gärna av er om ni vill ha ett upplägg för flera projekt.",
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
