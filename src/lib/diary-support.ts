/** Shared factual copy; documentation support is not legal compliance or notice delivery. */
export const DIARY_AGREEMENT_TEXT = 'Stöd för löpande dokumentation i projekt där AB 04 eller ABT 06 gäller. Dagboken ersätter inte avtalets krav på underrättelser, beställningar eller godkännanden.';
export const diaryDetailsInput = {
  incidents: '', instructions: '', deliveries: '',
};
export type DiaryPerson = { employeeId: string; name: string; company: string };
export function diaryPeople(events: { employee_id: string; name: string; company: string; type: string; ts: string }[], date: string): DiaryPerson[] {
  const people = new Map<string, DiaryPerson>();
  const formatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' });
  for (const event of events) {
    if ((event.type === 'in' || event.type === 'out') && formatter.format(new Date(event.ts)) === date) {
      people.set(event.employee_id, { employeeId: event.employee_id, name: event.name, company: event.company });
    }
  }
  return [...people.values()].sort((a,b) => a.company.localeCompare(b.company,'sv') || a.name.localeCompare(b.name,'sv'));
}
export function shareIsAvailable(share: { revoked_at: string | null; expires_at: string }, now = Date.now()) {
  return share.revoked_at === null && Date.parse(share.expires_at) > now;
}