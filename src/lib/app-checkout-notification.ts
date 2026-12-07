/**
 * Browser-safe: påminnelse om utcheckning som telefonen själv visar i appskalet, med knappen "Checka ut" på notisen.
 * Notisen schemaläggs i telefonen vid incheckning och tas bort vid utcheckning – ingen notistjänst eller server behövs.
 * Tiden följer samma regler som webbens påminnelse (checkout-reminder.ts), så app och webb påminner lika.
 */
import { REMINDER_MIN_CHECKED_IN_MS } from "./checkout-reminder";
import { nativePlugin } from "./native-bridge";

const PLUGIN = "LocalNotifications";
const ACTION_TYPE = "BL_CHECKOUT";
export const CHECKOUT_ACTION_ID = "checkout";
export const CHECKOUT_INTENT_EVENT = "bl-checkout-intent";
const INTENT_KEY = "bl-checkout-intent";
/** Så länge efter trycket på notisen får utcheckningen göras automatiskt; därefter krävs ett vanligt tryck på knappen. */
export const CHECKOUT_INTENT_MAX_AGE_MS = 2 * 60_000;
const TZ = "Europe/Stockholm";

function stockholmParts(d: Date) {
  const p: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d)) {
    if (part.type !== "literal") p[part.type] = part.value;
  }
  return p;
}

/** Svensk väggklocka (datum + HH:MM) som tidpunkt, med hänsyn till sommar- och vintertid. */
export function stockholmTimeToUtc(date: string, time: string): Date {
  const naive = new Date(`${date}T${time}:00Z`);
  const p = stockholmParts(naive);
  const shown = Date.parse(`${p["year"]}-${p["month"]}-${p["day"]}T${p["hour"] === "24" ? "00" : p["hour"]}:${p["minute"]}:00Z`);
  return new Date(naive.getTime() - (shown - naive.getTime()));
}

/**
 * När notisen ska visas: projektets påminnelsetid samma svenska dag som incheckningen.
 * Ingen notis om tiden redan passerat eller om personen checkat in mindre än två timmar före – samma regel som på webben.
 */
export function reminderFireAt(timeLocal: string, checkedInAt: Date, now: Date): Date | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(timeLocal) || Number.isNaN(checkedInAt.getTime())) return null;
  const p = stockholmParts(checkedInAt);
  const at = stockholmTimeToUtc(`${p["year"]}-${p["month"]}-${p["day"]}`, timeLocal);
  if (at.getTime() - checkedInAt.getTime() < REMINDER_MIN_CHECKED_IN_MS) return null;
  return at.getTime() > now.getTime() ? at : null;
}

/** Ett fast nummer per projekt, så att en ny incheckning ersätter den gamla notisen i stället för att lägga till en. */
export function notificationIdFor(projectId: string): number {
  let h = 7;
  for (let i = 0; i < projectId.length; i++) h = (h * 31 + projectId.charCodeAt(i)) % 2_000_000_000;
  return h + 1;
}

export type CheckoutIntent = { token: string; employeeId: string; at: number };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const sessionStore = (): Store | null => { try { return window.sessionStorage; } catch { return null; } };

export function rememberCheckoutIntent(intent: CheckoutIntent, store: Store | null = sessionStore()) {
  try { store?.setItem(INTENT_KEY, JSON.stringify(intent)); } catch { /* utan lagring öppnas bara sidan */ }
}

/** Sant en enda gång, och bara för rätt arbetsplats och person kort efter trycket på notisen. */
export function takeCheckoutIntent(token: string, employeeId: string, now: number, store: Store | null = sessionStore()): boolean {
  let intent: Partial<CheckoutIntent> | null = null;
  try { intent = JSON.parse(store?.getItem(INTENT_KEY) ?? "null") as Partial<CheckoutIntent> | null; } catch { intent = null; }
  if (!intent || typeof intent.at !== "number") return false;
  if (now - intent.at > CHECKOUT_INTENT_MAX_AGE_MS) { try { store?.removeItem(INTENT_KEY); } catch { /* ignore */ } return false; }
  if (intent.token !== token || intent.employeeId !== employeeId) return false;
  try { store?.removeItem(INTENT_KEY); } catch { /* ignore */ }
  return true;
}

export const checkoutNotificationAvailable = () => nativePlugin(PLUGIN) !== null;

type Permission = "granted" | "denied" | "prompt";
const permission = (r: unknown): Permission => {
  const v = (r as { display?: string } | null)?.display;
  return v === "granted" || v === "denied" ? v : "prompt";
};
export async function checkoutNotificationPermission(ask: boolean): Promise<Permission> {
  const plugin = nativePlugin(PLUGIN);
  if (!plugin) return "denied";
  try { return permission(await plugin.call(ask ? "requestPermissions" : "checkPermissions")); } catch { return "denied"; }
}

export async function cancelCheckoutNotification(projectId: string): Promise<void> {
  try { await nativePlugin(PLUGIN)?.call("cancel", { notifications: [{ id: notificationIdFor(projectId) }] }); } catch { /* fanns ingen */ }
}

export async function scheduleCheckoutNotification(input: {
  projectId: string; token: string; employeeId: string; title: string; body: string; actionTitle: string; at: Date;
}): Promise<boolean> {
  const plugin = nativePlugin(PLUGIN);
  if (!plugin) return false;
  try {
    // Knappen öppnar appen (telefonen låses upp först), så en stämpling kan aldrig ske av misstag från låsskärmen.
    await plugin.call("registerActionTypes", { types: [{ id: ACTION_TYPE, actions: [{ id: CHECKOUT_ACTION_ID, title: input.actionTitle, foreground: true }] }] });
    const id = notificationIdFor(input.projectId);
    await plugin.call("cancel", { notifications: [{ id }] }).catch(() => undefined);
    await plugin.call("schedule", {
      notifications: [{
        id, title: input.title, body: input.body, actionTypeId: ACTION_TYPE,
        // Tidpunkten skickas som datum (inte text): telefonen tolkar bara riktiga datum.
        schedule: { at: input.at, allowWhileIdle: true },
        extra: { token: input.token, employeeId: input.employeeId, projectId: input.projectId },
      }],
    });
    return true;
  } catch { return false; }
}

/** Lyssnar på tryck på notisen. `checkout` är sant när personen tryckte på knappen "Checka ut", annars öppnades bara notisen. */
export function onCheckoutNotification(handler: (hit: { token: string; employeeId: string; checkout: boolean }) => void): () => void {
  const plugin = nativePlugin(PLUGIN);
  if (!plugin) return () => undefined;
  return plugin.on("localNotificationActionPerformed", (data) => {
    const d = data as { actionId?: string; notification?: { extra?: { token?: unknown; employeeId?: unknown } } } | null;
    const token = d?.notification?.extra?.token;
    const employeeId = d?.notification?.extra?.employeeId;
    if (typeof token !== "string" || typeof employeeId !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(token)) return;
    if (d?.actionId !== CHECKOUT_ACTION_ID && d?.actionId !== "tap") return;
    handler({ token, employeeId, checkout: d.actionId === CHECKOUT_ACTION_ID });
  });
}
