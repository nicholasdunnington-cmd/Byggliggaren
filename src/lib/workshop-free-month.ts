// Gratis första månad på Byggliggaren gäller bara verkstäder (fordonsservice).
// Byggprojekt och övriga branscher betalar första månaden direkt i kassan.
export const WORKSHOP_INDUSTRY = "fordonsservice";
export const WORKSHOP_FREE_MONTH_DAYS = 30;

export function hasWorkshopFreeMonth(project: { site_brand?: string | null; industry?: string | null } | null | undefined) {
  if (!project) return false;
  return (project.site_brand ?? "byggliggaren") === "byggliggaren" && project.industry === WORKSHOP_INDUSTRY;
}

// Gratisperioden börjar på startdatumet om det ligger framåt i tiden, annars nu.
export function workshopTrialEnd(now: number, futureStart: number | null) {
  return Math.max(now, futureStart ?? now) + WORKSHOP_FREE_MONTH_DAYS * 24 * 60 * 60;
}
