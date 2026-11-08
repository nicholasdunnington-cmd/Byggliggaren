/** Construction-only policy; brand names are internal matching data, not public copy. */
const COMPETITORS = /\b(?:info[\s.-]*bri(?:c|ck|k)|smart[\s.-]*dok|personalkollen|nuba|chronox|elektronisk[\s.-]*personalliggare\.se|e[\s.-]*liggare\.se|timekeeper|bygglet|next[\s.-]*project|fieldly|flowa|hantverksdata|entre[\s.-]*office|struqtur|byggsamordnaren|workbuster|quinyx|tidomat|msite)\b/i;
const COMPARISONS = /konkurrent|jämför(?:else|elser|elsen|elserna)?[^.!?\n]{0,100}(?:leverantör|personalliggare|system|lösning|alternativ)|(?:leverantör|personalliggare|system|lösning)[^.!?\n]{0,100}jämför|prisjämförelse|rangordna|billigast|snabbast[^.!?\n]{0,40}väx|(?:kortbaserade system|andra system|traditionella system)[^.!?\n]{0,160}(?:kostar|avgift|bindningstid|kräver|dyra|onödig)|(?:bäst|bästa)[^.!?\n]{0,50}personalliggare|personalliggare[^.!?\n]{0,50}(?:bäst|bästa)/i;

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(textOf).join(" ");
  if (value && typeof value === "object") return Object.values(value).map(textOf).join(" ");
  return "";
}

function normalizedText(value: unknown): string {
  let text = textOf(value);
  try { text = decodeURIComponent(text); } catch { /* Plain text can contain percent signs. */ }
  return text.replace(/&#(?:x([a-f\d]+)|(\d+));/gi, (_, hex, decimal) => String.fromCodePoint(parseInt(hex ?? decimal, hex ? 16 : 10)))
    .replace(/<[^>]*>/g, " ").replace(/[\u200b-\u200d\ufeff]/g, "").normalize("NFKC");
}

export function isConstructionEditorialAllowed(site: string, value: unknown): boolean {
  if (site !== "byggliggaren") return true;
  const text = normalizedText(value);
  return !COMPETITORS.test(text) && !COMPARISONS.test(text);
}

/** Third-party ID card system name used as a selling point (not neutral facts). Applies to new content only. */
const ID_SYSTEM = String.raw`id[\s-]?0?6`;
const ID_SYSTEM_MARKETING = new RegExp(
  String.raw`(?:utan|slipp(?:er|a)?|ersätt(?:er|a)?|istället för|alternativ(?:et)? till|billigare än|byt(?:a)? (?:ut|från)|krångliga|dyra|onödiga?)(?![a-zåäö]*\s+(?:inte|ej|aldrig)\b)[^.!?\n]{0,25}\b${ID_SYSTEM}|\b${ID_SYSTEM}[\s-]*(?:tvång|krångel|fritt|fri)\b|\b${ID_SYSTEM}\b[^.!?\n]{0,40}(?:onödig|dyrt|krångligt|behövs inte|slipper)`,
  "i",
);

/** Incorrect or disparaging statements about the ID card system (false facts, disparagement, implied affiliation). */
export const ID_SYSTEM_FALSE_CLAIM = new RegExp(
  String.raw`(?:slår|bättre än|ersätter|ersätta|ersättning för|ersättare till)(?![a-zåäö]*\s+(?:inte|ej|aldrig)\b)[^.!?\n]{0,25}\b${ID_SYSTEM}|\b${ID_SYSTEM}\b[^.!?\n]{0,40}(?:krånglar|fungerar dåligt|är dyrt|är föråldrat|glöms hemma|drivs av byggföretagen|är (?:ett )?(?:lag)?krav (?:enligt|i) lag(?:en)?|krävs enligt lag)|(?:godkänd|certifierad|rekommenderad) (?:av|hos) ${ID_SYSTEM}\b|\b${ID_SYSTEM}[\s-]*(?:partner|kompatibel|certifierad|godkänd|ansluten)`,
  "i",
);

export function isNewConstructionContentAllowed(site: string, value: unknown): boolean {
  if (!isConstructionEditorialAllowed(site, value)) return false;
  if (site !== "byggliggaren") return true;
  const text = normalizedText(value);
  return !ID_SYSTEM_MARKETING.test(text) && !ID_SYSTEM_FALSE_CLAIM.test(text);
}

export function assertConstructionEditorialAllowed(site: string, value: unknown): void {
  if (!isConstructionEditorialAllowed(site, value)) {
    throw new Error("Byggliggaren publicerar inte konkurrentnamn, leverantörsjämförelser eller marknadsrankningar. Ändra innehållet innan publicering.");
  }
  if (!isNewConstructionContentAllowed(site, value)) {
    throw new Error("Byggliggaren använder inte ID06 som säljargument (t.ex. \"utan ID06\", \"slipp ID06\"). Förklara ID06 sakligt eller skriv \"utan kortläsare\". Felaktiga eller nedsättande påståenden om ID06 (t.ex. att Byggliggaren ersätter ID06 eller antyder samarbete) är inte tillåtna.");
  }
}