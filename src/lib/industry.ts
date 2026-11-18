export const INDUSTRY_LABELS: Record<string, string> = {
  bygg: "Bygg och anläggning",
  restaurang: "Restaurang, café & bar",
  frisor: "Frisör & skönhetsvård",
  fordonsservice: "Fordonsservice",
  livsmedelsgrossist: "Livsmedelsgrossist",
  tvatteri: "Tvätteri",
};

export const INDUSTRY_SHORT: Record<string, string> = {
  bygg: "Bygg",
  restaurang: "Restaurang",
  frisor: "Frisör",
  fordonsservice: "Fordon",
  livsmedelsgrossist: "Livsmedel",
  tvatteri: "Tvätteri",
};

/** Default för äldre projekt/användare utan angiven bransch. */
export const DEFAULT_INDUSTRY = "bygg";

export function industryLabel(value: string | null | undefined): string {
  const key = (value ?? DEFAULT_INDUSTRY).toLowerCase();
  return INDUSTRY_LABELS[key] ?? key;
}

export function industryShort(value: string | null | undefined): string {
  const key = (value ?? DEFAULT_INDUSTRY).toLowerCase();
  return INDUSTRY_SHORT[key] ?? key;
}

/** Gissa bransch utifrån vilken landningssida besökaren kom in på. */
export function industryFromPath(path: string | null | undefined): string | null {
  if (!path) return null;
  const p = path.toLowerCase();
  if (p.includes("/personalliggare-for/restaurang")) return "restaurang";
  if (p.includes("/personalliggare-for/frisor")) return "frisor";
  if (p.includes("/personalliggare-for/fordonsservice")) return "fordonsservice";
  if (p.includes("/personalliggare-for/livsmedelsgrossist")) return "livsmedelsgrossist";
  if (p.includes("/personalliggare-for/tvatteri")) return "tvatteri";
  if (
    p.includes("personalliggare-bygg") ||
    p.includes("personalliggare-elektriker") ||
    p.includes("personalliggare-vvs") ||
    p.includes("personalliggare-snickare") ||
    p.includes("personalliggare-malare") ||
    p.includes("personalliggare-plattsattare") ||
    p.includes("personalliggare-taklaggare") ||
    p.includes("personalliggare-fasad") ||
    p.includes("personalliggare-rivning") ||
    p.includes("personalliggare-markarbeten") ||
    p.includes("personalliggare-anlaggning") ||
    p.includes("personalliggare-mark-anlaggning") ||
    p.includes("personalliggare-rot")
  )
    return "bygg";
  return null;
}
