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
export function projectMissing(project: { name?: string; address?: string; city?: string; byggherre?: string; byggherre_org_nr?: string; huvudentreprenor?: string; org_nr?: string; skv_id?: string }) {
  return (['name', 'address', 'city', 'byggherre', 'byggherre_org_nr', 'huvudentreprenor', 'org_nr', 'skv_id'] as const).filter(key => !project[key]?.trim()).map(key => ({ name: 'Projektnamn', address: 'Adress', city: 'Ort', byggherre: 'Byggherrens namn', byggherre_org_nr: 'Byggherrens organisationsnummer / identitetsnummer', huvudentreprenor: 'Huvudentreprenörens företagsnamn', org_nr: 'Huvudentreprenörens organisationsnummer / utländskt registreringsnummer', skv_id: 'Byggarbetsplats-ID (kontrollera om tillämpligt)' })[key]);
}
// Pure additions (missing identity filled, name extended keeping every existing word) apply directly;
// any removal or replacement of stored data requires project-admin review.
export function completionDecision(current: { name: string; personal_number?: string | null }, proposed: { name: string; identity: string }) {
  const norm = (s: string) => s.trim().split(/\s+/).filter(Boolean);
  const oldWords = norm(current.name).map(w => w.toLowerCase());
  const newWords = norm(proposed.name);
  const lower = newWords.map(w => w.toLowerCase());
  const keepsAllWords = oldWords.every(w => lower.includes(w));
  const storedIdentity = current.personal_number?.trim() ?? '';
  const identity = proposed.identity.trim();
  const identityChanges = Boolean(storedIdentity) && Boolean(identity) && identity !== storedIdentity;
  const direct = newWords.length > 0 && keepsAllWords && !identityChanges;
  return {
    direct,
    update: { name: newWords.join(' '), personal_number: storedIdentity || identity },
  };
}
// No stored identity value may cross the worker-facing RPC boundary.
export function workerCompletionView(person: Pick<QualityPerson, 'name' | 'personal_number'>, pending: boolean) {
  return { name: person.name, missing: personMissing(person), identityMissing: !person.personal_number?.trim(), pending };
}