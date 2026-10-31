export interface StartReminderProject {
  active: boolean | null;
  stripe_subscription_id: string | null;
  site_brand: string | null;
  start_date: string | null;
}

export function reminderDay(now: Date): string | null {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find(p => p.type === type)?.value;
  if (get('hour') !== '14') return null;
  const day = new Date(`${get('year')}-${get('month')}-${get('day')}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

export function canSendStartReminder(project: StartReminderProject, now: Date): boolean {
  const day = reminderDay(now);
  return day !== null && project.start_date === day && project.active === false
    && !project.stripe_subscription_id && project.site_brand === 'byggliggaren';
}

export function startReminderKey(projectId: string, startDate: string): string {
  return `project-start-reminder-${projectId}-${startDate}`;
}