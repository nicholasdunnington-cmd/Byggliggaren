/** Optional card number on a person (construction projects only); never part of the Skatteverket register. */
export const CARD_NUMBER_MAX = 40;

export function cleanCardNumber(value: unknown): string {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, CARD_NUMBER_MAX);
}

/** The field is shown only for Byggliggaren construction projects, never on restaurant or pizza brands. */
export function showsCardNumberField(brand: string | null | undefined, industry: string | null | undefined): boolean {
  return (brand ?? "byggliggaren") === "byggliggaren" && (industry ?? "bygg") === "bygg";
}
