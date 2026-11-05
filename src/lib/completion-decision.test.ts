import { it } from 'node:test';
import assert from 'node:assert/strict';
import { completionDecision } from './data-quality';
it('saknad identitet och utökat namn sparas direkt', () => {
  const d = completionDecision({ name: 'Erik', personal_number: '' }, { name: 'Erik Svensson', identity: '19800101-1234' });
  assert.equal(d.direct, true); assert.equal(d.update.personal_number, '19800101-1234');
});
it('borttaget namn kräver projektadmin', () => assert.equal(completionDecision({ name: 'Erik Johan', personal_number: '1' }, { name: 'Erik', identity: '' }).direct, false));
it('ändrat namn kräver projektadmin', () => assert.equal(completionDecision({ name: 'Erik', personal_number: '' }, { name: 'Anders Svensson', identity: '' }).direct, false));
it('ändrat personnummer kräver projektadmin', () => assert.equal(completionDecision({ name: 'Erik', personal_number: '111' }, { name: 'Erik S', identity: '222' }).direct, false));
