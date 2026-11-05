export type QualityPerson = { id: string; name: string; personal_number?: string | null; company_id?: string; companies?: { name: string } };
export function personMissing(person: Pick<QualityPerson, 'name' | 'personal_number'>) {
  const missing: string[] = [];
  if (person.name.trim().split(/\s+/).filter(Boolean).length < 2) missing.push('Fullständigt namn (kontrollera)');
  if (!person.personal_number?.trim()) missing.push('Personnummer / annan identitetsuppgift');
  return missing;
}
export function companyMissing(company: { name?: string | null; org_nr?: string | null }) {
  return [!company.name?.trim() && 'Företagsnamn', !company.org_nr?.trim() && 'Organisationsnummer / utländskt registreringsnummer'].filter((v): v is string => Boolean(v));
}
export function projectMissing(project: { name?: string; address?: string; city?: string; byggherre?: string; huvudentreprenor?: string; org_nr?: string; skv_id?: string }) {
  return (['name', 'address', 'city', 'byggherre', 'huvudentreprenor', 'org_nr', 'skv_id'] as const).filter(key => !project[key]?.trim()).map(key => ({ name: 'Projektnamn', address: 'Adress', city: 'Ort', byggherre: 'Byggherre', huvudentreprenor: 'Huvudentreprenör', org_nr: 'Organisationsnummer', skv_id: 'Byggarbetsplats-ID (kontrollera om tillämpligt)' })[key]);
}
// No stored identity value may cross the worker-facing RPC boundary.
export function workerCompletionView(person: Pick<QualityPerson, 'name' | 'personal_number'>, pending: boolean) {
  return { name: person.name, missing: personMissing(person), identityMissing: !person.personal_number?.trim(), pending };
}