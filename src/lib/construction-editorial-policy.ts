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

export function assertConstructionEditorialAllowed(site: string, value: unknown): void {
  if (!isConstructionEditorialAllowed(site, value)) {
    throw new Error("Byggliggaren publicerar inte konkurrentnamn, leverantörsjämförelser eller marknadsrankningar. Ändra innehållet innan publicering.");
  }
}