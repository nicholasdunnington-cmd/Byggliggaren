// Delad, webbläsarsäker logik för provperioden på tillägget Arbetsmiljö & Dokument.
export const ADDON_TRIAL_DAYS = 14;
export const ADDON_NET_PRICE_LABEL = "229 kr/mån exkl. moms";

/** Datum då första dragningen tidigast sker om provperioden startar `from`. */
export function addonFirstChargeDate(from: Date = new Date()): Date {
  return new Date(from.getTime() + ADDON_TRIAL_DAYS * 24 * 60 * 60 * 1000);
}

export function formatSwedishDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("sv-SE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Stockholm",
  });
}

/** Läsbar status för tillägget i stället för Stripes råa statuskoder. */
export function addonStatusLabel(status: string | null | undefined, cancelAtPeriodEnd: boolean): string {
  if (cancelAtPeriodEnd) return "uppsagt";
  switch (status) {
    case "trialing":
      return "gratis provperiod";
    case "past_due":
      return "betalning misslyckades";
    case "canceled":
      return "avslutat";
    default:
      return "aktivt";
  }
}

/** Provperioden nämns bara inloggat, när projektet är aktiverat men tillägget inte är det. */
export function showAddonTrialOffer(state: { projectActive: boolean; addonActive: boolean }) {
  return state.projectActive && !state.addonActive;
}
