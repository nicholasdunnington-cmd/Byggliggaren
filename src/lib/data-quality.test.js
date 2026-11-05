import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { personMissing, companyMissing, projectMissing, workerCompletionView } from './data-quality';
describe('Kvalitetskontroll och integritet', () => {
  it('flaggar enbart förnamn för kontroll', () => assert.equal(personMissing({ name: 'Henrik', personal_number: '19800101-1234' }).length, 1));
  it('flaggar saknad identitetsuppgift', () => assert.equal(personMissing({ name: 'Henrik Eriksson', personal_number: '' }).length, 1));
  it('accepterar annan registrerad identitetsuppgift utan att uppfinna personnummer', () => assert.deepEqual(personMissing({ name: 'John Smith', personal_number: 'Passport GB 1234' }), []));
  it('lämnar aldrig ut lagrat personnummer till arbetaren', () => { const result = workerCompletionView({ name:'Henrik', personal_number:'19800101-1234' }, false); assert.equal(JSON.stringify(result).includes('19800101-1234'), false); assert.equal(result.identityMissing, false); });
  it('flaggar saknat organisationsnummer', () => assert.equal(companyMissing({ name: 'AB', org_nr:'' }).length, 1));
  it('visar projektets saknade fält', () => assert.equal(projectMissing({}).length, 7));
});