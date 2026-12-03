/**
 * Browser-safe kontroll av att en Google-träff verkligen är det sökta företaget.
 * Google Maps returnerar gärna en granne på samma adress när företaget saknas,
 * och då får fel företag ett mejl med någon annans namn i texten.
 */
const LEGAL = new Set(["ab", "aktiebolag", "aktiebolaget", "hb", "handelsbolag", "kb", "kommanditbolag", "publ", "ek", "for", "ekonomisk", "forening"]);
const FILLER = new Set(["i", "och", "o", "the", "of", "and", "sverige", "sweden", "nordic", "norden", "group", "gruppen"]);
const GENERIC = /^(redovisning|bokforing|bokslut|revision|revisor|ekonomi|ekonom|lon|loner|skatt|konsult|consult|radgiv|byra|byran|tjanst|service|services|administration|forvaltning|partner|partners|foretag|kontor|accounting|audit|management|restaurang|restaurant|pizzeria|pizza|cafe|kafe|kok|kitchen|bar|grill|krog|bistro|sushi|kebab|konditori|bageri|lunch|mat)/;

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’`´]/g, "");
function tokens(s: string | null | undefined): string[] {
  return fold(s ?? "").split(/[^a-z0-9]+/).filter((t) => t && !LEGAL.has(t) && !FILLER.has(t));
}

/**
 * Sant bara när det ena namnets ord helt ryms i det andra och minst ett av de
 * gemensamma orden är särskiljande (inte branschord eller ortsnamn).
 * "Avanta AB" ↔ "Avanta Ekonomitjänster AB, Uppsala" godkänns;
 * "Visby Redovisningstjänst AB" ↔ "Assistina" eller "Visby Redovisning AB" gör det inte.
 */
export function companyNameMatches(wanted: string | null | undefined, found: string | null | undefined, city?: string | null): boolean {
  const a = tokens(wanted), b = tokens(found);
  if (!a.length || !b.length) return false;
  if (a.join(" ") === b.join(" ")) return true;
  const [small, big] = a.length <= b.length ? [a, new Set(b)] : [b, new Set(a)];
  if (!small.every((t) => big.has(t))) return false;
  const place = new Set(tokens(city));
  return small.some((t) => t.length > 1 && !GENERIC.test(t) && !place.has(t));
}

/** Träffen godkänns om den matchar något av företagets kända namn (t.ex. arbetsställe eller juridiskt namn). */
export function anyCompanyNameMatches(wanted: Array<string | null | undefined>, found: string | null | undefined, city?: string | null): boolean {
  return wanted.some((w) => companyNameMatches(w, found, city));
}
