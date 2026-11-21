/** Browser-safe helpers for tilldelade offentliga byggupphandlingar (TED) – Byggliggaren. */

/** Över detta belopp (kr) tas kontraktet inte med: storbolag och ramavtal har redan egna system. */
export const TENDER_MAX_VALUE_SEK = 15_000_000;
/** Hur många dagar bakåt den automatiska hämtningen tittar. */
export const TENDER_LOOKBACK_DAYS = 14;
export const TENDER_PAGE_SIZE = 50;
export const TENDER_SIGNUP_URL = "https://byggliggaren.com/personalliggare-bygg";

/** Upphandlingar som föreskriver ID06 sorteras bort. */
export function mentionsId06(...texts: (string | null | undefined)[]) {
  return texts.some((t) => !!t && /\bid[\s-]?06\b/i.test(t));
}

/** Tas med: inget ID06-krav och belopp högst 15 Mkr (okänt belopp tas med). */
export function isTenderAllowed(a: { value: number | null; texts: (string | null | undefined)[] }) {
  if (a.value != null && a.value > TENDER_MAX_VALUE_SEK) return false;
  return !mentionsId06(...a.texts);
}

/** TED-titlar börjar med "Sverige – Kategori – Projekt"; behåll projektdelen. */
export function cleanTenderTitle(t: string) {
  const parts = t.split(" – ").map((s) => s.trim()).filter(Boolean);
  return (parts.length >= 3 ? parts.slice(2).join(" – ") : parts.at(-1) ?? t).trim();
}

export function formatSek(v: number | null | undefined) {
  if (v == null) return "Belopp okänt";
  return v >= 1_000_000 ? `${(v / 1_000_000).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} Mkr` : `${Math.round(v / 1000)} tkr`;
}

type MailRow = { title: string; buyer?: string | null; name: string };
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
      "Så fungerar det:",
      TENDER_SIGNUP_URL,
      "",
      "Det kostar 299 kr/mån exkl. moms per projekt, utan bindningstid.",
      "",
      "Vänliga hälsningar,",
      "Nicholas",
      "Byggliggaren",
      "info@byggliggaren.com",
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
      "Så fungerar det:",
      TENDER_SIGNUP_URL,
      "",
      "Det kostar 299 kr/mån exkl. moms per projekt, utan bindningstid.",
    ].join("\n"),
  };
}
