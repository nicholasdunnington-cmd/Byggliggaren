import { outreachMediaLines } from "./outreach-media";
import { SENDER_LEGAL_LINE } from "./sender-identity";
import { mailtoHref } from "./scb-restaurants";
// Webbläsarsäkra hjälpare för restaurangleads från Google Maps (via Apify).

export const LEAD_STATUSES = ["ny", "kontaktad", "registrerad", "ej_intressant", "avregistrerad"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  ny: "Ny",
  kontaktad: "Kontaktad",
  registrerad: "Registrerad",
  ej_intressant: "Ej intressant",
  avregistrerad: "Vill inte kontaktas",
};

/** Högst 100 ställen per körning totalt och bara ställen med färre än 3 recensioner. */
export const LEAD_LIMITS = { maxTerms: 8, maxPerSearch: 100, maxPerRun: 100, maxReviews: 2 } as const;

export function leadRunMaxItems(input: Pick<LeadSearchInput, "searchTerms" | "maxPerSearch">): number {
  return Math.min(LEAD_LIMITS.maxPerRun, input.searchTerms.length * input.maxPerSearch);
}

export type LeadSearchInput = {
  searchTerms: string[];
  location: string;
  maxPerSearch: number;
  maxReviews: number;
  withEmail: boolean;
};

export function normalizeLeadSearch(input: LeadSearchInput): LeadSearchInput {
  const searchTerms = [...new Set((input.searchTerms ?? []).map((t) => String(t).trim()).filter(Boolean))];
  const location = String(input.location ?? "").trim();
  if (!searchTerms.length) throw new Error("Ange minst ett sökord.");
  if (searchTerms.length > LEAD_LIMITS.maxTerms) throw new Error(`Högst ${LEAD_LIMITS.maxTerms} sökord per sökning.`);
  if (searchTerms.some((t) => t.length > 60)) throw new Error("Sökorden får vara högst 60 tecken.");
  if (!location || location.length > 100) throw new Error("Ange ort, t.ex. Stockholm.");
  const maxPerSearch = Math.round(Number(input.maxPerSearch));
  if (!Number.isFinite(maxPerSearch) || maxPerSearch < 1 || maxPerSearch > LEAD_LIMITS.maxPerSearch) {
    throw new Error(`Antal träffar per sökord ska vara 1–${LEAD_LIMITS.maxPerSearch}.`);
  }
  const maxReviews = Math.round(Number(input.maxReviews));
  if (!Number.isFinite(maxReviews) || maxReviews < 0 || maxReviews > LEAD_LIMITS.maxReviews) {
    throw new Error(`Max antal recensioner ska vara 0–${LEAD_LIMITS.maxReviews}.`);
  }
  return { searchTerms, location, maxPerSearch, maxReviews, withEmail: !!input.withEmail };
}

// Apifys pris per plats (Starter-nivå) + kontaktsökning. Avrundat uppåt för marginal.
const USD_PER_PLACE = 0.004;
const USD_PER_CONTACT = 0.002;
export const SEK_PER_USD = 11;

export function estimateLeadSearchUsd(input: Pick<LeadSearchInput, "searchTerms" | "maxPerSearch" | "withEmail">): number {
  const places = leadRunMaxItems(input);
  return places * (USD_PER_PLACE + (input.withEmail ? USD_PER_CONTACT : 0));
}

/** Kostnadstak som skickas till Apify så att en körning aldrig kan dra iväg (Apifys minsta tillåtna tak är 0,50 USD). */
export function leadSearchChargeCapUsd(input: Pick<LeadSearchInput, "searchTerms" | "maxPerSearch" | "withEmail">): number {
  const cap = Math.round((estimateLeadSearchUsd(input) * 1.5 + 0.1) * 100) / 100;
  return Math.min(5, Math.max(0.5, cap));
}

export function buildApifyInput(input: LeadSearchInput) {
  return {
    searchStringsArray: input.searchTerms,
    locationQuery: input.location.includes(",") ? input.location : `${input.location}, Sverige`,
    maxCrawledPlacesPerSearch: input.maxPerSearch,
    language: "sv",
    countryCode: "se",
    scrapeContacts: input.withEmail,
    website: "allPlaces",
    maxReviews: 0,
    maxImages: 0,
  };
}

export type ApifyPlace = {
  placeId?: string | null;
  title?: string | null;
  categoryName?: string | null;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  website?: string | null;
  emails?: unknown;
  totalScore?: number | null;
  reviewsCount?: number | null;
  url?: string | null;
  searchString?: string | null;
  permanentlyClosed?: boolean | null;
};

export type LeadRow = {
  place_id: string;
  name: string;
  category: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  website: string | null;
  email: string | null;
  emails: string[];
  reviews_count: number | null;
  rating: number | null;
  maps_url: string | null;
  search_term: string | null;
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const IGNORED_EMAIL = /(example\.|sentry|wixpress|noreply|no-reply|\.(png|jpe?g|gif|webp|svg)$)/i;

function cleanEmails(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out = value
    .map((e) => String(e ?? "").trim().toLowerCase())
    .filter((e) => e.length <= 254 && EMAIL_RE.test(e) && !IGNORED_EMAIL.test(e));
  return [...new Set(out)];
}

const str = (v: unknown) => {
  const s = typeof v === "string" ? v.trim() : "";
  return s ? s : null;
};

/** Gör om en Google Maps-träff till ett lead, eller null om den inte ska sparas. */
export function placeToLead(place: ApifyPlace, maxReviews: number): LeadRow | null {
  const placeId = str(place.placeId);
  const name = str(place.title);
  if (!placeId || !name) return null;
  if (place.permanentlyClosed) return null;
  const reviews = typeof place.reviewsCount === "number" ? place.reviewsCount : 0;
  if (reviews > maxReviews) return null;
  const emails = cleanEmails(place.emails);
  return {
    place_id: placeId,
    name,
    category: str(place.categoryName),
    address: str(place.address),
    city: str(place.city),
    phone: str(place.phone),
    website: str(place.website),
    email: emails[0] ?? null,
    emails,
    reviews_count: reviews,
    rating: typeof place.totalScore === "number" ? place.totalScore : null,
    maps_url: str(place.url),
    search_term: str(place.searchString),
  };
}

export const SIGNUP_URL = "https://restaurangboken.se/?utm_source=leads&utm_medium=email&utm_campaign=nya-restauranger";

export function leadEmailDraft(lead: { name: string }) {
  const subject = `Personalliggare, schema och egenkontroll för ${lead.name}`;
  const body = [
    "Hej!",
    "",
    `Jag hittade ${lead.name} på Google Maps och ville tipsa om Restaurangboken – digital personalliggare, schema och egenkontroll för restauranger och kaféer i en och samma tjänst.`,
    "",
    "Personalen checkar in och ut med mobilen via en QR-kod, och liggaren möter Skatteverkets krav.",
    "",
    "I samma tjänst sköter ni schemat: planera passen, publicera schemat direkt i personalens mobil och låt dem byta pass med varandra. Kvälls- och helgtimmar räknas ut automatiskt och underlaget kan exporteras till lönen.",
    "",
    "Egenkontrollen för livsmedel ingår också: personalen signerar dagens kontrollpunkter och temperaturer för kyl och frys i mobilen, avvikelser sparas och allt går att visa upp när kommunens livsmedelsinspektör kommer på besök.",
    "",
    "Allt ingår för 849 kr/mån exkl. moms, första månaden är gratis och upp till tre verksamhetsställen ingår. Ingen bindningstid.",
    "",
    "Kom igång på ett par minuter:",
    SIGNUP_URL,
    "",
    "Vill ni inte få fler mejl från oss räcker det att svara \"nej tack\".",
    "",
    ...outreachMediaLines("restaurangboken"),
    "Vänliga hälsningar,",
    "Nicholas",
    "Restaurangboken.se",
    SENDER_LEGAL_LINE,
  ].join("\n");
  return { subject, body };
}

/** Länktext i den kopierade (HTML) versionen, i stället för den långa adressen. */
export const LEAD_LINK_TEXT = "Kom igång på restaurangboken.se";

export function leadMailtoHref(lead: { name: string; email: string | null }) {
  // CRLF-radbrytningar via mailtoHref, annars slår Outlook ihop styckena.
  return mailtoHref(lead.email, leadEmailDraft(lead));
}

export const RUN_ACTIVE_STATUSES = new Set(["READY", "RUNNING", "IMPORTING"]);
export const RUN_STATUS_LABELS: Record<string, string> = {
  READY: "Startar",
  RUNNING: "Söker",
  IMPORTING: "Sparar träffar",
  SUCCEEDED: "Klar",
  FAILED: "Misslyckades",
  ABORTED: "Avbruten",
  "TIMED-OUT": "Tog för lång tid",
};
