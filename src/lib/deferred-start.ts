/** Browser-safe helpers for projects whose start date lies in the future. */
export function futureStartDate(startDate: string | null | undefined, now = Date.now()): Date | null {
  if (!startDate) return null;
  const ms = new Date(`${String(startDate).slice(0, 10)}T00:00:00Z`).getTime();
  return Number.isFinite(ms) && ms > now ? new Date(ms) : null;
}

export function formatSvDate(d: Date): string {
  return d.toLocaleDateString("sv-SE", { day: "numeric", month: "long" });
}

/** Date the next charge happens: 30 days after the start date. */
export function firstRenewalAfterStart(start: Date): Date {
  return new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
}
