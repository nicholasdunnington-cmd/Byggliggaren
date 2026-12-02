/** Browser-safe avsändaruppgifter för leadmejl: marknadsföringslagen kräver att det framgår vilket bolag som står bakom utskicket. */
export const SENDER_LEGAL_LINE = "Valverick AB · Org.nr 559573-1869 · Stockholm";

const PLACEHOLDER_NAME = /^(okänt|okänd|okand|okant|unknown|saknas|n\/a|na|null|undefined|-+)$/i;
/** Förnamn att hälsa med; tomt när registret saknar namn (t.ex. "Okänt") eller namnet är ett bolag, så att mejlet inleds med "Hej!". */
export function greetingFirstName(name: string | null | undefined) {
  const full = (name ?? "").trim();
  const first = full.split(/\s+/)[0] ?? "";
  if (!first || PLACEHOLDER_NAME.test(first) || !/\p{L}/u.test(first) || /\b(ab|hb|kb)\b/i.test(full)) return "";
  return first;
}

/**
 * Sant när organisationsnumret är ett personnummer, dvs. enskild firma. Obeställd e-postreklam till fysiska personer
 * kräver samtycke (marknadsföringslagen 19 §), så sådana kontakter får aldrig schemalagda utskick.
 * Juridiska personer har alltid minst 20 som "månad" (tredje och fjärde siffran); SCB skriver dem med prefixet 16.
 */
export function isPrivatePersonOrgNr(v: unknown) {
  const d = String(v ?? "").replace(/\D/g, "");
  if (d.length === 12 && (d.startsWith("19") || d.startsWith("20"))) return true;
  if (d.length !== 10 && d.length !== 12) return false;
  const month = Number(d.slice(-10).slice(2, 4));
  return month < 20;
}
