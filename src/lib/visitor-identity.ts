export type IdentityRow = { user_id?: string | null; ts: string };

export function registrationsWithoutActivity<T extends { id: string; email: string | null }>(registrations: T[], activity: { user_id?: string | null }[], excludedEmails: Set<string>): T[] {
  const identified = new Set(activity.map((row) => row.user_id).filter(Boolean));
  return registrations.filter((row) => !identified.has(row.id) && !excludedEmails.has(row.email?.toLowerCase() ?? ""));
}

/** Identity comes from the latest authenticated activity, not a marketing-only subset. */
export function latestVisitorUser(rows: IdentityRow[]): string | null {
  return [...rows]
    .filter((row) => row.user_id)
    .sort((a, b) => b.ts.localeCompare(a.ts))[0]?.user_id ?? null;
}

export function retainVisitorRow(row: { user_id?: string | null; visitor_id: string; session_id: string }, excludedVisitors: Set<string>, excludedSessions: Set<string>): boolean {
  // A registered visitor remains visible even if the same device also checked in.
  if (row.user_id) return true;
  return !excludedVisitors.has(row.visitor_id) && !excludedSessions.has(row.session_id);
}