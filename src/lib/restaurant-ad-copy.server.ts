/**
 * Restaurangbokens Google Ads-texter (sökkampanjen "Restaurangboken Search").
 * Hålls här så att samma varumärkes- och tonspärr som för sajten testar annonserna.
 */
export const RESTAURANT_AD_HEADLINES = [
  "Restaurangboken",
  "Personalliggare restaurang",
  "Personalliggare för café",
  "Möter Skatteverkets krav",
  "Första månaden gratis",
  "Stämpla in med QR-kod",
  "Schema, tid och liggare",
  "Ingen hårdvara behövs",
  "Ingen bindningstid",
  "849 kr/mån efter gratis",
  "Incheckning på 22 språk",
  "Digital stämpelklocka",
];

export const RESTAURANT_AD_DESCRIPTIONS = [
  "Personalliggare, schema och stämpelklocka för restaurang och café i samma tjänst.",
  "Personalen checkar in med QR-kod i mobilen, utan app. Möter Skatteverkets krav.",
  "Första månaden gratis, därefter 849 kr/mån exkl. moms. Ingen bindningstid.",
  "Visa närvaro och historik vid kontrollbesök och exportera tidrapporter till lönen.",
];

export const RESTAURANT_AD_KEYWORDS: { text: string; matchType: "EXACT" | "PHRASE" }[] = [
  { text: "personalliggare restaurang", matchType: "EXACT" },
  { text: "personalliggare restaurang", matchType: "PHRASE" },
  { text: "elektronisk personalliggare restaurang", matchType: "PHRASE" },
  { text: "digital personalliggare restaurang", matchType: "PHRASE" },
  { text: "beställa personalliggare restaurang", matchType: "PHRASE" },
  { text: "stämpelklocka restaurang", matchType: "PHRASE" },
  { text: "personalliggare café", matchType: "PHRASE" },
  { text: "stämpelklocka café", matchType: "PHRASE" },
];

/** Andra aktörers varumärken läggs som negativa sökord – vi budar aldrig på dem. */
export const RESTAURANT_AD_BRAND_NEGATIVES = ["caspeco", "planday", "quinyx", "personalkollen", "tamigo", "workbuster", "tidomat", "timekeeper"];

export const RESTAURANT_AD_NEGATIVES = ["gratis", "jobb", "lediga jobb", "mall", "excel", "pizzeria", "bygg", "frisör", ...RESTAURANT_AD_BRAND_NEGATIVES];
