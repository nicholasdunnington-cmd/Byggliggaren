const BASE = "https://www.skatteverket.se/foretag/arbetsgivare/personalliggare";

export const SKATTEVERKET_LINKS = {
  general: { href: BASE, label: "Skatteverkets regler för personalliggare" },
  construction: { href: `${BASE}/personalliggarebyggbranschen.4.7be5268414bea0646949797.html`, label: "Skatteverkets regler för personalliggare i byggbranschen" },
  developer: { href: `${BASE}/personalliggarebyggbranschen/byggherrensskyldigheter.4.5a85666214dbad743ff86a4.html`, label: "Skatteverket om byggherrens skyldigheter och undantag" },
  restaurant: { href: `${BASE}/personalliggarerestaurang.4.4c6191e3115d2ea500880001977.html`, label: "Skatteverkets regler för personalliggare i restaurang" },
  beauty: { href: `${BASE}/personalliggarekroppsochskonhetsvard.4.2cf1b5cd163796a5c8bb517.html`, label: "Skatteverkets regler för kropps- och skönhetsvård" },
  vehicle: { href: `${BASE}/personalliggarefordonservice.4.2cf1b5cd163796a5c8bb4de.html`, label: "Skatteverkets regler för personalliggare i fordonsservice" },
  laundry: { href: `${BASE}/personalliggaretvatteri.4.4c6191e3115d2ea500880001967.html`, label: "Skatteverkets regler för personalliggare i tvätteri" },
  companyInfo: { href: "https://www.skatteverket.se/hamtaforetagsinformation", label: "Skatteverkets tjänst Hämta företagsinformation" },
  wholesale: { href: `${BASE}/personalliggarelivsmedelochtobaksgrossister.4.2cf1b5cd163796a5c8bb4f1.html`, label: "Skatteverkets regler för livsmedels- och tobaksgrossister" },
} as const;

export type SkatteverketTopic = keyof typeof SKATTEVERKET_LINKS;

export function industrySkatteverketTopic(industry: string): SkatteverketTopic {
  if (/restaurang|café|bar/.test(industry)) return "restaurant";
  if (/frisör|skönhet/.test(industry)) return "beauty";
  if (/fordon|bil|däck|lack|plåt/.test(industry)) return "vehicle";
  if (/tvätt/.test(industry)) return "laundry";
  if (/grossist/.test(industry)) return "wholesale";
  return "general";
}