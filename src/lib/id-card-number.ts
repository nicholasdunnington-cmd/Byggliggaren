/** Optional card number on a person (construction projects only); never part of the Skatteverket register. */
export const CARD_NUMBER_MAX = 40;

export function cleanCardNumber(value: unknown): string {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, CARD_NUMBER_MAX);
}

/** The field is shown only for Byggliggaren construction projects, never on restaurant or pizza brands. */
export function showsCardNumberField(brand: string | null | undefined, industry: string | null | undefined): boolean {
  return (brand ?? "byggliggaren") === "byggliggaren" && (industry ?? "bygg") === "bygg";
}

/** Wording chosen by the owner: general access-card term, ID06 only as an example. */
export const CARD_NUMBER_LABEL = "Kortnummer för behörighetskort (t.ex. ID06)";

/** A project may require the card number on new and edited people. Off by default, construction projects only. */
export function requiresCardNumber(project: { site_brand?: string | null; industry?: string | null; card_number_required?: boolean | null } | null | undefined): boolean {
  return project?.card_number_required === true && showsCardNumberField(project.site_brand, project.industry);
}

/** Quality-check remark for a person without a card number on a project that requires it. */
export function cardNumberMissing(required: boolean, cardNumber: string | null | undefined): string[] {
  return required && !cleanCardNumber(cardNumber) ? ["Kortnummer för behörighetskort"] : [];
}
