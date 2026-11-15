/** Browser-safe helpers for the SCB restaurant register (Restaurangboken leads). */
export const SCB_SNI_CODES = {
  "56110": "Restaurang",
  "56120": "Mobil restaurang",
  "56300": "Bar",
} as const;
export type ScbSni = keyof typeof SCB_SNI_CODES;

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
export function formatOrgNr(peOrgNr: string | null) {
  if (!peOrgNr) return "";
  const d = peOrgNr.replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `${d.slice(0, 6)}-${d.slice(6)}` : peOrgNr;
}

// ---- Uppsökande mejl och Google-sökning (webbläsarsäkert) ----
export const SCB_SIGNUP_URL = "https://restaurangboken.se";
export const FOLLOWUP_AFTER_DAYS = 7;

/** Personlig startlänk: förifyller verksamhetens namn och adress på restaurangboken.se/start. */
export function scbStartUrl(token: string | null | undefined) {
  return token && /^[0-9a-f]{32}$/.test(token) ? `${SCB_SIGNUP_URL}/start?t=${token}` : SCB_SIGNUP_URL;
}

type MailRow = { name: string | null; company_name: string | null; city: string | null; email?: string | null; invite_token?: string | null };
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
    subject: `Grattis till ${n} – och en sak som är skön att bocka av direkt`,
    body: [
      "Hej!",
      "",
      `Först och främst: stort grattis till starten av ${n}! Riktigt roligt med en ny satsning${city ? ` i ${city}` : ""}.`,
      "",
      "Under en uppstart är det tusen saker att hålla i huvudet – menyer, leveranser, tillstånd och bemanning. Ett vänligt tips från oss är att sätta rutinerna för personal och tider direkt från start.",
      "",
      "Skatteverket gör ofta oanmälda kontrollbesök hos nya restauranger för att kontrollera personalliggaren. Det onödigaste som finns under en nystart är en kontrollavgift på 12 500 kr (plus 2 500 kr per oregistrerad person) bara för att någon glömt signera en papperslista vid dörren.",
      "",
      "Restaurangboken.se är en svensk digital personalliggare som anpassar sig efter hur ni vill jobba:",
      "",
      "• Flexibel incheckning: Personalen scannar en QR-kod med mobilen, eller stämplar in på en gemensam iPad eller dator vid personalingången.",
      "• Enkelt eller komplett: Använd den som en ren personalliggare, eller slå på schemaläggning och automatiskt OB- och löneunderlag om ni vill ha det samlat.",
      "• Möter Skatteverkets krav: Alltid uppdaterad och redo att visas upp på skärmen direkt vid en kontroll.",
      "",
      "För att ge er en trygg start får ni prova Restaurangboken helt kostnadsfritt i 30 dagar. Ni binder inte upp er på någonting – passar det inte avslutar ni med ett enkelt klick.",
      "",
      "Vi har redan förberett er personalliggare med namn och adress – ni kan starta direkt här:",
      scbStartUrl(r.invite_token),
      "",
      "Stort lycka till med öppningen!",
      "",
      "Vänliga hälsningar,",
      "Nicholas",
      "Restaurangboken.se",
      "info@restaurangboken.se",
      "",
      "Vill ni inte ha fler tips från oss? Svara bara \"nej tack\" så hör vi inte av oss igen.",
    ].join("\n"),
  };
}

export function scbFollowupEmail(r: MailRow) {
  const n = placeName(r);
  return {
    subject: `Snabbkoll för ${n} – smarta funktioner vid nystart`,
    body: [
      "Hej!",
      "",
      `Hoppas uppstarten av ${n} rullar på bra!`,
      "",
      "Jag hör av mig kort för att tipsa om tre funktioner i Restaurangboken.se som sparar mycket tid i restaurangvardagen:",
      "",
      "• Skanna ID-kort: Lägg till ny personal på några sekunder genom att fota ID-kortet eller körkortet – uppgifterna läses in automatiskt.",
      "• Varning för saknade uppgifter: Systemet larmar direkt om obligatoriska uppgifter (som personnummer) saknas, så ni inte riskerar anmärkningar vid kontroll.",
      "• Perfekt för inhoppare: Nya timanställda scannar bara QR-koden och checkar in direkt – inga appar att ladda ner.",
      "",
      "Har ni hunnit testa? Ni har fortfarande 30 dagar helt gratis att prova i lugn och ro – er personalliggare är redan förberedd:",
      scbStartUrl(r.invite_token),
      "",
      "Hör av er om ni vill ha hjälp att komma igång på två minuter.",
      "",
      "Vänliga hälsningar,",
      "Nicholas",
      "Restaurangboken.se",
      "info@restaurangboken.se",
      "",
      "Vill ni inte få fler tips från oss? Svara bara \"nej tack\".",
    ].join("\n"),
  };
}

/** Radbrytningar som CRLF (%0D%0A) enligt mailto-standarden, annars slår vissa mejlappar ihop allt till ett stycke. */
export function mailtoHref(to: string | null | undefined, m: { subject: string; body: string }) {
  const body = m.body.replace(/\r?\n/g, "\r\n");
  return `mailto:${encodeURIComponent(to ?? "")}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(body)}`;
}

export function isFollowupDue(r: { contacted_at: string | null; followup_sent_at: string | null; status: string }, now = new Date()) {
  if (!r.contacted_at || r.followup_sent_at || r.status !== "kontaktad") return false;
  return now.getTime() - new Date(r.contacted_at).getTime() >= FOLLOWUP_AFTER_DAYS * 86400000;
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
