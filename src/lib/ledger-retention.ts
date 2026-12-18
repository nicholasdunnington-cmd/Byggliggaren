/**
 * Gallring av personalliggaren för avslutade projekt (webbläsarsäker regel).
 * Lagen kräver att uppgifterna sparas två år efter utgången av det kalenderår då
 * verksamheten avslutades; vi sparar ett antal hela kalenderår efter det år då
 * projektet senast användes och raderar sedan projektet med alla uppgifter.
 */
export const LEDGER_RETENTION_YEARS = 3;

/** Högst så här många projekt raderas per körning, så att ett fel aldrig kan tömma mycket på en gång. */
export const LEDGER_PURGE_MAX_PER_RUN = 25;

const yearFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric" });

export function stockholmYear(ms: number): number {
  return Number(yearFormat.format(new Date(ms)));
}

/** Projekt skapade från och med detta datum kan inte vara aktuella för radering ännu. */
export function ledgerPurgeCreatedBefore(now: number): string {
  return `${stockholmYear(now) - LEDGER_RETENTION_YEARS}-01-01T00:00:00Z`;
}

export type LedgerRetentionProject = {
  active: boolean | null;
  created_at: string;
  end_date: string | null;
};

/** Senaste tidpunkt då projektet användes: sista stämpling, slutdatum eller skapande, det som är senast. */
export function ledgerLastActivity(project: LedgerRetentionProject, lastStampIso: string | null): number | null {
  const values = [lastStampIso, project.end_date, project.created_at]
    .map((v) => (v ? Date.parse(v) : NaN))
    .filter((v) => Number.isFinite(v));
  return values.length ? Math.max(...values) : null;
}

/**
 * Sant först när projektet är avslutat och hela spartiden har gått.
 * Ett aktivt projekt, eller ett projekt utan känd tidpunkt, raderas aldrig.
 */
export function isDueForLedgerPurge(project: LedgerRetentionProject, lastStampIso: string | null, now: number): boolean {
  if (project.active !== false) return false;
  const last = ledgerLastActivity(project, lastStampIso);
  if (last === null || last > now) return false;
  return stockholmYear(now) - stockholmYear(last) > LEDGER_RETENTION_YEARS;
}
