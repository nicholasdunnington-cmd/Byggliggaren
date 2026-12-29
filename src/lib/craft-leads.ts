/** Browser-safe: små hantverksbolag ur SCB som får Entreprenadkolls utskick. Rör aldrig Byggliggarens listor. */
import { SENDER_LEGAL_LINE } from "./sender-identity";

/** SNI 2025-koder för hantverk som ofta utförs hos privatkunder. */
export const CRAFT_SCB_CODES = {
  "41000": "Bygg och snickeri (husbyggande)",
  "43320": "Byggnadssnickeri",
  "43330": "Golv och vägg",
  "43341": "Måleri",
  "43342": "Glasmästeri",
  "43310": "Puts",
  "43210": "Elinstallation",
  "43221": "VVS (rör)",
  "43222": "Ventilation",
  "43412": "Takarbeten",
  "43411": "Byggplåtslageri",
  "43910": "Murning",
  "43350": "Övrig slutbehandling",
} as const;
export type CraftScbCode = keyof typeof CRAFT_SCB_CODES;
/** Förvalda branscher; övriga kryssas i vid behov eftersom registren är stora. */
export const CRAFT_DEFAULT_CODES: CraftScbCode[] = ["41000", "43320", "43330", "43341", "43210", "43221"];
export const CRAFT_PAGE_SIZE = 50;

/** SCB:s minsta storleksklass med anställda är 1–4 (klass 2); en finare uppdelning än så finns inte i registret. */
export const CRAFT_SIZE_CLASS = 2;
export function isCraftCompanySizeAllowed(cls: number | string | null | undefined) {
  return cls != null && cls !== "" && Number(cls) === CRAFT_SIZE_CLASS;
}

export const EK_FILM_URL = "https://entreprenadkoll.se/#film";
export const EK_TRIAL_URL = "https://entreprenadkoll.se/logga-in";
/** Korta länktexter i HTML-versionen av mejlen. */
export const CRAFT_LINK_LABELS: Record<string, string> = {
  [EK_FILM_URL]: "Se filmen om Entreprenadkoll (60 sekunder)",
  [EK_TRIAL_URL]: "Testa Entreprenadkoll gratis i 30 dagar",
};

const SIGN = [
  "Vänliga hälsningar,", "Nicholas", "Entreprenadkoll", "info@entreprenadkoll.se", SENDER_LEGAL_LINE, "",
  "Vill ni inte ha fler mejl från mig? Svara bara \"nej tack\" så stryker jag er direkt.",
];
/** Provperioden gäller hela kontot och kräver inget kort; priset därefter står med så att erbjudandet är komplett. */
const TRIAL_LINES = [
  "Ni kan testa alla funktioner gratis i 30 dagar, helt utan kortuppgifter:",
  EK_TRIAL_URL,
  "",
  "Vill ni fortsätta efter provmånaden kostar det 329 kr/mån exkl. moms per person. Annars händer ingenting.",
];

type MailRow = { name: string };
export function legacyCraftEmail(r: MailRow) {
  return {
    subject: "En enklare vardag med kunderna – testa Entreprenadkoll gratis i 30 dagar",
    body: [
      "Hej!",
      "",
      `Jag hör av mig till er på ${r.name.trim()} eftersom ni gör jobb hos kunder där mycket bestäms i sms, mejl och samtal. Då är det lätt att det i efterhand blir oklart vad ni egentligen kom överens om.`,
      "",
      "Vi har byggt Entreprenadkoll, en svensk tjänst för mindre hantverksföretag. Den håller ihop hela jobbet på ett ställe, från första kontakten till fakturaunderlaget:",
      "",
      "– Prata in jobbet direkt hos kunden, så blir det en färdig beskrivning som du läser igenom.",
      "– Offerten utgår från branschens standardvillkor, och kunden godkänner via en länk i mobilen utan konto eller app.",
      "– Ändringar och tilläggsarbeten skickas på samma sätt, med pris och foto, och kundens klartecken sparas.",
      "– Kunden fyller själv i de uppgifter som behövs för ROT.",
      "– Timmar, material och foton samlas på jobbet och blir ett fakturaunderlag.",
      "",
      "Se hur det fungerar på 60 sekunder:",
      EK_FILM_URL,
      "",
      ...TRIAL_LINES,
      "",
      "Entreprenadkoll fungerar i webbläsaren och finns som app till mobilen.",
      "",
      ...SIGN,
    ].join("\n"),
  };
}

/** `sent` är t.ex. "den 4 januari". */
export function craftFollowupEmail(_r: MailRow, sent: string) {
  return {
    subject: "Hann ni titta på Entreprenadkoll?",
    body: [
      "Hej igen!",
      "",
      `Jag hörde av mig ${sent} om Entreprenadkoll, tjänsten som håller ihop offert, tilläggsarbeten, ROT-uppgifter och fakturaunderlag för mindre hantverksföretag. Hann ni titta på det?`,
      "",
      ...TRIAL_LINES,
      "",
      "Vill ni prova på nästa jobb? Hör gärna av er om ni har frågor – ett kort svar räcker.",
      "",
      ...SIGN,
    ].join("\n"),
  };
}

export type CraftVariant = "A" | "B";
export const CRAFT_VARIANT_DAILY_MAX = 60;
export const craftVariant = (v: unknown): CraftVariant | null => v === "A" || v === "B" ? v : null;
/** Samma balansregel som köns atomiska tilldelning; färre bokade platser får nästa mejl. */
export const nextCraftVariant = (a: number, b: number): CraftVariant => a <= b ? "A" : "B";
export function craftEmail(_r: MailRow, variant: CraftVariant = "A") {
  const intro = variant === "A" ? [
    "Jobb, priser och tillägg bestäms lätt i sms och samtal. När det är dags att fakturera kan det bli oklart vad som faktiskt ingick.", "",
    "Med Entreprenadkoll får kunden godkänna offert och tillägg via en länk i mobilen – utan konto eller app. Pris, foton och kundens klartecken samlas på jobbet. Tydligare för båda och mindre risk för missförstånd.", "",
    "När jobbet är klart skapas ett underlag som du för över till din bokföringsbyrå för fakturering.",
  ] : [
    "Blir det en del kvällsjobb med offerter, foton och ROT-uppgifter efter en dag hos kunderna?", "",
    "Med Entreprenadkoll kan du prata in jobbet på plats, läsa igenom beskrivningen och skicka offerten. Kunden godkänner via en länk i mobilen. Tillägg, timmar, material och ROT-uppgifter samlas på jobbet.", "",
    "När jobbet är klart skapas ett underlag som du för över till din bokföringsbyrå för fakturering.",
  ];
  return {
    subject: variant === "A" ? "Slipp bråk om vad ni kom överens om" : "Mindre pappersjobb efter att ni lämnat kunden",
    body: ["Hej!", "", ...intro, "", "Se hur det fungerar på 60 sekunder:", EK_FILM_URL, "", ...TRIAL_LINES, "", "Fungerar på webben och som app i mobilen.", "", ...SIGN].join("\n"),
  };
}

/** Inga EK-mejl lämnar kön om senaste inkorgskontrollen misslyckats eller inte läst alla nya svar. */
export const craftInboxReady = (scan: { ok: boolean; pending?: boolean } | undefined) => scan?.ok === true && scan.pending !== true;
