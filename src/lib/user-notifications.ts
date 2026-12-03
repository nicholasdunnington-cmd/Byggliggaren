/** Browser-safe: regler för notiserna vid klockan i inloggat läge. */
export type UserNotification = {
  id: string; kind: string; title: string; body: string; url: string; created_at: string; read_at: string | null; site_brand: string | null;
};
export const NOTIFICATION_LIMIT = 20;

/** Notiser utan projekt gäller alla sajter; övriga visas bara på sin egen sajt. */
export const forSite = (rows: UserNotification[], brand: string) => rows.filter((n) => !n.site_brand || n.site_brand === brand);
export const unreadCount = (rows: UserNotification[]) => rows.filter((n) => !n.read_at).length;
/** Bara adresser inom appen öppnas; allt annat går till projektlistan. */
export const safeNotificationUrl = (url: string | null | undefined) => (url && /^\/(?!\/)[A-Za-z0-9/_\-$.?=&%]*$/.test(url) ? url : "/projekt");

const timeFmt = new Intl.DateTimeFormat("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
const dayFmt = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" });
const dateKey = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" });
export function notificationWhen(iso: string, now = new Date()) {
  const d = new Date(iso);
  if (dateKey.format(d) === dateKey.format(now)) return `i dag ${timeFmt.format(d)}`;
  if (dateKey.format(d) === dateKey.format(new Date(now.getTime() - 86_400_000))) return `i går ${timeFmt.format(d)}`;
  return dayFmt.format(d);
}
