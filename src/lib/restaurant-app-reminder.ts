/**
 * Restaurangbokens appmejl: dagen efter att en verksamhet skapats får ägaren ett mejl
 * med länkar till appen i App Store och Google Play. Reglerna är webbläsarsäkra och testade.
 */
export const RESTAURANT_APP_REMINDER_TEMPLATE = "restaurant-app-reminder";

/** Missade körningar tas igen så här många dygn bakåt; äldre verksamheter får inget mejl i efterhand. */
export const APP_REMINDER_LOOKBACK_DAYS = 3;

export interface AppReminderProject {
  site_brand: string | null;
  parent_project_id: string | null;
  active: boolean | null;
  created_at: string;
}

/** Datum (ÅÅÅÅ-MM-DD) i svensk tid. */
export function stockholmDay(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
}

/** Sant från och med dagen efter skapandet (svensk tid), enbart för aktiva huvudverksamheter på Restaurangboken. */
export function isDueForAppReminder(project: AppReminderProject, now: Date): boolean {
  if (project.site_brand !== "personalloggen" || project.parent_project_id || project.active !== true) return false;
  const created = new Date(project.created_at);
  if (Number.isNaN(created.getTime())) return false;
  const ageMs = now.getTime() - created.getTime();
  if (ageMs < 0 || ageMs > APP_REMINDER_LOOKBACK_DAYS * 24 * 60 * 60 * 1000) return false;
  return stockholmDay(created) < stockholmDay(now);
}

/** Förnamn med stor första bokstav, eller undefined när namn saknas. */
export function reminderFirstName(fullName: string | null | undefined): string | undefined {
  const first = fullName?.trim().split(/\s+/)[0];
  if (!first) return undefined;
  return first.charAt(0).toLocaleUpperCase("sv-SE") + first.slice(1);
}
