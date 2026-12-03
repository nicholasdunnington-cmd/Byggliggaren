// Aktuell version av användarvillkoren. Bumpa version + datum när villkoren ändras.
export const TERMS_VERSION = "2026-12-03";
export const TERMS_UPDATED_AT = "2026-12-03";

export function formatTermsDate(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("sv-SE", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
