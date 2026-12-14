import { outreachMediaLines } from "./outreach-media";
/** Browser-safe helpers for tak-, fasad-, mark- och installationsentreprenörer (Byggliggaren). */
import { SENDER_LEGAL_LINE } from "./sender-identity";
import { ADDON_MAIL_LINE } from "./construction-addon";
export const TRADE_SCB_CODES = {
  "43412": "Takarbeten",
  "43411": "Byggplåtslageri",
  "43910": "Murning och fasad",
  "43120": "Mark- och grundarbeten",
  "43210": "Elinstallation",
  "43221": "VVS (rör)",
  "43222": "Ventilation",
} as const;
export type TradeScbCode = keyof typeof TRADE_SCB_CODES;
/** Förvalda branscher vid hämtning; installation är stora register och väljs till vid behov. */
export const TRADE_DEFAULT_CODES: TradeScbCode[] = ["43412", "43411", "43910", "43120"];
export const TRADE_ENRICH_BATCH = 60;
export const TRADE_PAGE_SIZE = 50;

/** SCB storleksklass 2–5 = 1–49 anställda: tar egna entreprenader med underentreprenörer men är inte storbolag. */
export const TRADE_MIN_CLASS = 2;
export const TRADE_MAX_CLASS = 5;
export function isTradeCompanySizeAllowed(cls: number | string | null | undefined) {
  const n = Number(cls);
  return cls != null && cls !== "" && Number.isFinite(n) && n >= TRADE_MIN_CLASS && n <= TRADE_MAX_CLASS;
}

const PAGE: Record<string, { path: string; work: string }> = {
  "43412": { path: "/personalliggare-taklaggare", work: "takjobb" },
  "43411": { path: "/personalliggare-taklaggare", work: "tak- och plåtjobb" },
  "43910": { path: "/personalliggare-fasad", work: "fasadjobb" },
  "43120": { path: "/personalliggare-markarbeten", work: "markjobb" },
  "43210": { path: "/personalliggare-elektriker", work: "installationsjobb" },
  "43221": { path: "/personalliggare-vvs", work: "installationsjobb" },
  "43222": { path: "/personalliggare-vvs", work: "installationsjobb" },
};
export function tradeLandingUrl(sni: string | null | undefined) {
  return `https://byggliggaren.com${PAGE[sni ?? ""]?.path ?? "/personalliggare-bygg"}`;
}

/** Vilken sorts jobb branschen tar, för mejltexter ("takjobb", "fasadjobb" …). */
export const tradeWork = (sni: string | null | undefined) => PAGE[sni ?? ""]?.work ?? "entreprenader";

type MailRow = { name: string; sni?: string | null };
export function tradeEmail(r: MailRow) {
  const work = PAGE[r.sni ?? ""]?.work ?? "entreprenader";
  return {
    subject: `Personalliggare på era ${work} – en QR-kod för hela laget`,
    body: [
      "Hej!",
      "",
      `Jag hör av mig eftersom ni på ${r.name.trim()} säkert tar ${work} där ni har underentreprenörer på plats. När byggkostnaden överstiger fyra prisbasbelopp ska det finnas en elektronisk personalliggare, och ofta hamnar ansvaret hos er.`,
      "",
      "Vi driver Byggliggaren, en svensk digital personalliggare som möter Skatteverkets krav. Ni sätter upp en QR-kod på ställningen, vid infarten eller i boden, och alla – även underentreprenörerna – checkar in med sin egen mobil. Ingen hårdvara att hyra och ingen bod med el som krävs.",
      "",
      "Så här fungerar det för er bransch:",
      tradeLandingUrl(r.sni),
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
