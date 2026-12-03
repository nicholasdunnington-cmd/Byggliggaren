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

const distinctive = (name: string | null | undefined, city?: string | null) => {
  const place = new Set(tokens(city));
  return tokens(name).filter((t) => t.length > 2 && !GENERIC.test(t) && !place.has(t));
};

/** Namnen ett lead kan omtalas med i ett mejl: ägare, bolag och arbetsställe. */
export function leadIdentityNames(raw: { owner_name?: unknown; company_name?: unknown; name?: unknown } | null | undefined): string[] {
  return [raw?.owner_name, raw?.company_name, raw?.name].map((v) => (typeof v === "string" ? v.trim() : "")).filter(Boolean);
}

/**
 * Kontroll före varje utskick: delas adressen av ett annat lead med ett orelaterat
 * namn går det inte att veta vems adressen är, och då får mejlet inte nämna det här
 * företaget. Kontor i samma kedja (gemensamt särskiljande ord) och företag vars namn
 * syns i adressens domän godkänns. Returnerar det krockande namnet, annars null.
 */
export function sharedAddressConflict(names: string[], email: string, others: string[][], city?: string | null): string | null {
  const own = names.flatMap((n) => distinctive(n, city));
  const domain = fold(email.split("@")[1] ?? "").replace(/[^a-z0-9]/g, "");
  if (own.some((t) => t.length > 3 && domain.includes(t))) return null;
  for (const other of others) {
    if (!other.length) continue;
    const related = other.some((o) => names.some((n) => companyNameMatches(n, o, city)) || distinctive(o, city).some((t) => own.includes(t)));
    if (!related) return other[0] ?? null;
  }
  return null;
}
