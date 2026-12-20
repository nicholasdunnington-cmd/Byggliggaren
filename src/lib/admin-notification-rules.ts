export const ADMIN_NOTIFICATION_EMAIL = "nicholas.dunnington@gmail.com";
export type NotificationBrand = "byggliggaren" | "pizza" | "personalloggen" | "entreprenadkoll";
export type AdminEvent = "signup" | "project_created" | "project_activated" | "project_free_started" | "subscription_paid" | "subscription_started";
export function notificationBrandName(brand?: string | null) {
  return brand === "entreprenadkoll" ? "Entreprenadkoll" : brand === "personalloggen" ? "Restaurangboken" : brand === "pizza" ? "Pizzaregistret" : "Byggliggaren";
}
export function adminNotificationSubject(event?: string, brand?: string | null) {
  const title = event === "signup" ? "Ny registrering" : event === "project_created" ? "Nytt projekt skapat" :
    event === "project_activated" ? "Projekt aktiverat och betalt" : event === "project_free_started" ? "Verksamhet aktiverad – gratismånad" :
    event === "subscription_paid" ? "Abonnemang tecknat och betalt" : event === "subscription_started" ? "Abonnemang tecknat – provperioden pågår" : "Ny händelse";
  return `${notificationBrandName(brand)} – ${title}`;
}
export function shouldNotifyFirstPayment(paidAmount: number, previousPaidCount: number) {
  return paidAmount > 0 && previousPaidCount === 0;
}
export function paidActivationKey(environment: string, subscriptionId: string) {
  return `admin-paid-activation-${environment}-${subscriptionId}`;
}
/** Entreprenadkoll: kortet är registrerat men första dragningen kommer först när provperioden är slut. */
export function ekStartedKey(environment: string, subscriptionId: string) {
  return `admin-ek-started-${environment}-${subscriptionId}`;
}
/** The notice is sent under the name of the site where it happened; the address stays on the one verified sender domain. */
export function adminNotificationFrom(brand?: string | null) {
  return `${notificationBrandName(brand)} <noreply@byggliggaren.com>`;
}
/** Which site a sign-in started on, read from the links in the sign-in mail (the link itself or where it returns). */
export function notificationBrandFromUrls(urls: Array<string | null | undefined>): NotificationBrand {
  const text = urls.filter(Boolean).map((u) => { try { return decodeURIComponent(u as string); } catch { return u as string; } }).join(" ");
  const on = (hosts: string) => new RegExp(`//(www\\.)?(${hosts})\\.se(?=[/:?#&\\s]|$)`, "i").test(text);
  if (on("entreprenadkoll")) return "entreprenadkoll";
  if (on("restaurangboken|personalloggen")) return "personalloggen";
  if (on("pizzaregistret|pizzeriaregistret")) return "pizza";
  return "byggliggaren";
}
