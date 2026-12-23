/**
 * Browser-safe: Entreprenadkolls påminnelser som telefonen själv visar – ingen notistjänst eller server.
 * De läggs upp på nytt varje gång jobblistan läses i appen, så de följer alltid jobbens aktuella läge.
 */
import { stockholmTimeToUtc } from "./app-checkout-notification";
import { invoiceStage } from "./ek-jobs";
import { paymentDue } from "./ek-export";
import { nativePlugin } from "./native-bridge";

const PLUGIN = "LocalNotifications";
const OFF_KEY = "ek-reminders-off";
const DAY_MS = 24 * 60 * 60 * 1000;
/** Fasta nummer, så att en ny påminnelse ersätter den gamla i stället för att läggas till. */
export const EK_REMINDER_IDS = { invoice: 910_001, overdue: 910_002 } as const;
/** Så länge får ett klart jobb ligga ofakturerat innan telefonen påminner. */
export const EK_INVOICE_REMINDER_DAYS = 3;
/** Har appen öppnats efter den tiden dröjer nästa påminnelse en vecka: notiser ska hjälpa, inte tjata. */
export const EK_REPEAT_DAYS = 7;
const HOUR = "08:00";

export type EkReminderJob = { status: string; updated_at?: string | null; invoiced_at?: string | null; paid_at?: string | null; payment_days?: number | null };
export type EkReminder = { id: number; title: string; body: string; at: Date };

/** Första klockan åtta svensk tid som ligger efter tidpunkten. */
export function nextMorning(after: Date): Date {
  const day = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const same = stockholmTimeToUtc(day(after), HOUR);
  return same.getTime() > after.getTime() ? same : stockholmTimeToUtc(day(new Date(same.getTime() + 26 * 60 * 60 * 1000)), HOUR);
}

/** Vad telefonen ska påminna om just nu: högst en påminnelse om att fakturera och en om passerad betalningstid. */
export function ekReminderPlan(jobs: EkReminderJob[], now: Date): EkReminder[] {
  const plan: EkReminder[] = [];
  const toInvoice = jobs.filter(job => invoiceStage(job) === "fakturera");
  if (toInvoice.length > 0) {
    const oldest = Math.min(...toInvoice.map(job => { const t = new Date(job.updated_at ?? "").getTime(); return Number.isNaN(t) ? now.getTime() : t; }));
    const threshold = oldest + EK_INVOICE_REMINDER_DAYS * DAY_MS;
    const at = nextMorning(new Date(threshold > now.getTime() ? threshold : now.getTime() + (EK_REPEAT_DAYS - 1) * DAY_MS));
    plan.push({ id: EK_REMINDER_IDS.invoice, title: "Entreprenadkoll", body: toInvoice.length === 1 ? "Du har ett jobb att fakturera." : `Du har ${toInvoice.length} jobb att fakturera.`, at });
  }
  // Redan förfallna fakturor syns i listan; telefonen påminner bara när nästa betalningstid går ut.
  const upcoming = jobs.map(paymentDue).filter((due): due is Date => due != null && due.getTime() > now.getTime()).sort((a, b) => a.getTime() - b.getTime())[0];
  if (upcoming) plan.push({ id: EK_REMINDER_IDS.overdue, title: "Entreprenadkoll", body: "En faktura har passerat betalningstiden. Markera den som betald om pengarna har kommit.", at: nextMorning(upcoming) });
  return plan;
}

export const ekRemindersAvailable = () => nativePlugin(PLUGIN) !== null;
export function ekRemindersOff(): boolean { try { return window.localStorage.getItem(OFF_KEY) === "1"; } catch { return false; } }
export function setEkRemindersOff(off: boolean) { try { if (off) window.localStorage.setItem(OFF_KEY, "1"); else window.localStorage.removeItem(OFF_KEY); } catch { /* utan lagring gäller valet tills appen stängs */ } }

export async function cancelEkReminders(): Promise<void> {
  try { await nativePlugin(PLUGIN)?.call("cancel", { notifications: Object.values(EK_REMINDER_IDS).map(id => ({ id })) }); } catch { /* fanns inga */ }
}

/** Ersätter telefonens påminnelser med den aktuella planen. Frågar om lov först när det finns något att påminna om. */
export async function syncEkReminders(jobs: EkReminderJob[], now: Date = new Date()): Promise<"scheduled" | "none" | "denied" | "unavailable"> {
  const plugin = nativePlugin(PLUGIN);
  if (!plugin) return "unavailable";
  await cancelEkReminders();
  const plan = ekRemindersOff() ? [] : ekReminderPlan(jobs, now);
  if (plan.length === 0) return "none";
  try {
    let granted = ((await plugin.call("checkPermissions")) as { display?: string } | null)?.display;
    if (granted !== "granted" && granted !== "denied") granted = ((await plugin.call("requestPermissions")) as { display?: string } | null)?.display;
    if (granted !== "granted") return "denied";
    // Tidpunkten skickas som datum (inte text): telefonen tolkar bara riktiga datum.
    await plugin.call("schedule", { notifications: plan.map(item => ({ id: item.id, title: item.title, body: item.body, schedule: { at: item.at, allowWhileIdle: true } })) });
    return "scheduled";
  } catch { return "denied"; }
}
