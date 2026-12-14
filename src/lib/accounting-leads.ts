import { outreachMediaLines } from "./outreach-media";
import { SENDER_LEGAL_LINE } from "./sender-identity";
/** Browser-safe helpers för redovisningsbyråer som partners (multiplikatorer) till Byggliggaren och Restaurangboken. */
export const ACCOUNTING_SCB_CODES = {
  "69201": "Redovisning och bokföring",
  "69202": "Bokslut och revision",
} as const;
export type AccountingScbCode = keyof typeof ACCOUNTING_SCB_CODES;
export const ACCOUNTING_DEFAULT_CODES: AccountingScbCode[] = ["69201", "69202"];
export const ACCOUNTING_ENRICH_BATCH = 60;
export const ACCOUNTING_PAGE_SIZE = 50;

/** SCB storleksklass 2–6 = 1–99 anställda; enmansbolag utan anställda och stora revisionskedjor tas inte med. */
export const ACCOUNTING_MIN_CLASS = 2;
export const ACCOUNTING_MAX_CLASS = 6;
export function isAccountingCompanySizeAllowed(cls: number | string | null | undefined) {
  const n = Number(cls);
  return cls != null && cls !== "" && Number.isFinite(n) && n >= ACCOUNTING_MIN_CLASS && n <= ACCOUNTING_MAX_CLASS;
}

/** Partnermejl: presenterar tjänsterna och frågar om behov hos byråns kunder. Inget erbjudande eller gratismånad. */
export function accountingEmail(r: { name: string; sni?: string | null }) {
  return {
    subject: "Personalliggare hos era kunder – ser ni ett behov?",
    body: [
      "Hej!",
      "",
      `Jag hör av mig till er på ${r.name.trim()} med en kort fråga. Många av era kunder inom bygg, restaurang, café och fordonsservice ska enligt lag föra elektronisk personalliggare, och det är ofta redovisningskonsulten som upptäcker att den saknas.`,
      "",
      "Vi driver två svenska digitala personalliggare som möter Skatteverkets krav: Byggliggaren för byggprojekt och Restaurangboken för restauranger och caféer. Personalen checkar in med sin egen mobil via en QR-kod, ingen hårdvara behövs, och arbetade timmar kan exporteras som underlag till lönen.",
      "",
      "Läs mer:",
      "https://byggliggaren.com",
      "https://restaurangboken.se",
      "",
      "Min fråga: ser ni ett behov av den här typen av tjänst hos era kunder? Jag tar gärna emot era synpunkter, och om det är intressant kan vi prata om hur ni enkelt kan tipsa kunder vidare.",
      "",
      ...outreachMediaLines("byggliggaren"), ...outreachMediaLines("restaurangboken"),
      "Vänliga hälsningar,",
      "Nicholas",
      "Byggliggaren och Restaurangboken",
      "info@byggliggaren.com", SENDER_LEGAL_LINE,
      "",
      "Vill ni inte ha fler mejl från mig? Svara bara \"nej tack\" så stryker jag er direkt.",
    ].join("\n"),
  };
}

/** Google-sökning efter kontaktmejl: högst så här många byråer per körning, med hårt kostnadstak. */
export const ACCOUNTING_GOOGLE_BATCH = 100;
export const ACCOUNTING_GOOGLE_MAX_USD = 2;
export function accountingGoogleCostCap(n: number) {
  return Math.min(ACCOUNTING_GOOGLE_MAX_USD, Math.max(0.5, n * 0.012));
}

/** Byråer som ska sökas på Google: saknar e-post, har ingen e-postspärr och har inte redan sökts. */
export function needsAccountingGoogleLookup(r: { name: string | null; email: string | null; email_blocked: boolean; google_checked_at?: string | null }) {
  return !r.email && !r.email_blocked && !r.google_checked_at && !!r.name?.trim();
}

export function accountingSearchTerm(r: { name: string; street?: string | null; city?: string | null }) {
  return [r.name.trim(), r.street, r.city].filter(Boolean).join(", ");
}

const ROLE_EMAIL = /^(info|kontakt|contact|hej|hello|office|kontor|post|mail|byra|byran|redovisning|ekonomi|reception)@/;
const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const EMAIL_SKIP = /(example\.|sentry|wixpress|noreply|no-reply|\.(png|jpe?g|gif|webp|svg)$)/i;
/** Väljer byråns allmänna kontaktadress (info@, kontakt@ …) före en anställds personliga adress. */
export function pickAccountingEmail(v: unknown): string | null {
  const list = (Array.isArray(v) ? v : [])
    .map((e) => (typeof e === "string" ? e.trim().toLowerCase() : ""))
    .filter((s) => EMAIL_OK.test(s) && !EMAIL_SKIP.test(s));
  return list.find((s) => ROLE_EMAIL.test(s)) ?? list[0] ?? null;
}
