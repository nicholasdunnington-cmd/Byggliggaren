export interface StartReminderProject {
  active: boolean | null;
  stripe_subscription_id: string | null;
  site_brand: string | null;
  start_date: string | null;
}

/** day_before: kl. 14 dagen före start. start_day: kl. 06.45 på startdagen. */
export type StartReminderKind = 'day_before' | 'start_day';

export const START_REMINDER_TEMPLATES: Record<StartReminderKind, string> = {
  day_before: 'project-start-reminder',
  start_day: 'project-start-day-reminder',
};

const SEND_HOUR: Record<StartReminderKind, string> = { day_before: '14', start_day: '06' };
const DAY_OFFSET: Record<StartReminderKind, number> = { day_before: 1, start_day: 0 };

export function startReminderKind(templateName: string | null | undefined): StartReminderKind | null {
  if (templateName === START_REMINDER_TEMPLATES.day_before) return 'day_before';
  if (templateName === START_REMINDER_TEMPLATES.start_day) return 'start_day';
  return null;
}

/** Startdatumet som påminnelsen gäller just nu, eller null utanför sändningstimmen. */
export function reminderDay(now: Date, kind: StartReminderKind = 'day_before'): string | null {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find(p => p.type === type)?.value;
  if (get('hour') !== SEND_HOUR[kind]) return null;
  const day = new Date(`${get('year')}-${get('month')}-${get('day')}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + DAY_OFFSET[kind]);
  return day.toISOString().slice(0, 10);
}

export function canSendStartReminder(project: StartReminderProject, now: Date, kind: StartReminderKind = 'day_before'): boolean {
  const day = reminderDay(now, kind);
  return day !== null && project.start_date === day && project.active === false
    && !project.stripe_subscription_id && project.site_brand === 'byggliggaren';
}

export function startReminderKey(projectId: string, startDate: string, kind: StartReminderKind = 'day_before'): string {
  return `${START_REMINDER_TEMPLATES[kind]}-${projectId}-${startDate}`;
}
