import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { personMissing, companyMissing, projectMissing, workerCompletionView } from './data-quality';
describe('Kvalitetskontroll och integritet', () => {
  it('flaggar enbart förnamn för kontroll', () => assert.equal(personMissing({ name: 'Henrik', personal_number: '19800101-1234' }).length, 1));
  it('flaggar saknad identitetsuppgift', () => assert.equal(personMissing({ name: 'Henrik Eriksson', personal_number: '' }).length, 1));
  it('accepterar annan registrerad identitetsuppgift utan att uppfinna personnummer', () => assert.deepEqual(personMissing({ name: 'John Smith', personal_number: 'Passport GB 1234' }), []));
  it('lämnar aldrig ut lagrat personnummer till arbetaren', () => { const result = workerCompletionView({ name:'Henrik', personal_number:'19800101-1234' }, false); assert.equal(JSON.stringify(result).includes('19800101-1234'), false); assert.equal(result.identityMissing, false); });
  it('flaggar saknat organisationsnummer', () => assert.equal(companyMissing({ name: 'AB', org_nr:'' }).length, 1));
  it('visar projektets saknade fält', () => assert.equal(projectMissing({}).length, 8));
  const complete = { name: 'Projekt', address: 'Gatan 1', city: 'Stockholm', byggherre: 'Beställare AB', byggherre_org_nr: '556000-0001', huvudentreprenor: 'Bygg AB', org_nr: '556000-0002', skv_id: '123' };
  it('flaggar äldre projekt utan byggherrens nummer trots ifylld entreprenör', () => {
    const { byggherre_org_nr, ...older } = complete;
    assert.deepEqual(projectMissing(older), ['Byggherrens organisationsnummer / identitetsnummer']);
  });
  it('flaggar saknad byggherre separat', () => assert.deepEqual(projectMissing({ ...complete, byggherre: '' }), ['Byggherrens namn']));
  it('flaggar saknad huvudentreprenör separat', () => assert.deepEqual(projectMissing({ ...complete, huvudentreprenor: '' }), ['Huvudentreprenörens företagsnamn']));
  it('flaggar entreprenörens nummer även när byggherrens är ifyllt', () => assert.deepEqual(projectMissing({ ...complete, org_nr: '' }), ['Huvudentreprenörens organisationsnummer / utländskt registreringsnummer']));
  it('tar bort flaggorna när uppgifterna kompletterats', () => assert.deepEqual(projectMissing(complete), []));
  it('flaggar saknat UE-nummer utan att kräva svenskt format', () => {
    assert.deepEqual(companyMissing({ name: 'UE AB', org_nr: ' ' }), ['Organisationsnummer / utländskt registreringsnummer']);
    assert.deepEqual(companyMissing({ name: 'UE', org_nr: 'Foreign registration 123' }), []);
  });
});