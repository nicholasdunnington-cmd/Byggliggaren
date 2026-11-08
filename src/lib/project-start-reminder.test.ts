import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { canSendStartReminder, reminderDay, startReminderKey } from './project-start-reminder';

const project = { active: false, stripe_subscription_id: null, site_brand: 'byggliggaren', start_date: '2026-11-02' };
const winter = new Date('2026-11-01T13:00:00Z');
describe('projektstartpåminnelse', () => {
  it('går dagen före start kl. 14 svensk vintertid', () => assert.equal(canSendStartReminder(project, winter), true));
  it('går kl. 14 svensk sommartid', () => assert.equal(reminderDay(new Date('2026-07-01T12:00:00Z')), '2026-07-02'));
  it('går inte före kl. 14', () => assert.equal(canSendStartReminder(project, new Date('2026-11-01T12:59:00Z')), false));
  it('går inte på fel dag', () => assert.equal(canSendStartReminder(project, new Date('2026-10-31T13:00:00Z')), false));
  it('går inte efter aktivering', () => assert.equal(canSendStartReminder({ ...project, active: true }, winter), false));
  it('går inte efter betalstart även om active ännu är false', () => assert.equal(canSendStartReminder({ ...project, stripe_subscription_id: 'sub_test' }, winter), false));
  it('påverkar inte Pizzaregistret', () => assert.equal(canSendStartReminder({ ...project, site_brand: 'pizza' }, winter), false));
  it('påverkar inte Restaurangboken', () => assert.equal(canSendStartReminder({ ...project, site_brand: 'personalloggen' }, winter), false));
  it('saknat startdatum ger inget mejl', () => assert.equal(canSendStartReminder({ ...project, start_date: null }, winter), false));
  it('samma projekt och startdatum har samma idempotensnyckel', () => assert.equal(startReminderKey('p1', '2026-11-02'), 'project-start-reminder-p1-2026-11-02'));
});
const morningWinter = new Date('2026-11-02T05:45:00Z'); // 06.45 svensk vintertid
describe('påminnelse på startdagens morgon', () => {
  it('går kl. 06.45 svensk vintertid på startdagen', () => assert.equal(canSendStartReminder(project, morningWinter, 'start_day'), true));
  it('går kl. 06.45 svensk sommartid på startdagen', () => assert.equal(reminderDay(new Date('2026-07-02T04:45:00Z'), 'start_day'), '2026-07-02'));
  it('går inte kl. 05.45', () => assert.equal(canSendStartReminder(project, new Date('2026-11-02T04:45:00Z'), 'start_day'), false));
  it('går inte dagen före start', () => assert.equal(canSendStartReminder(project, new Date('2026-11-01T05:45:00Z'), 'start_day'), false));
  it('går inte efter aktivering', () => assert.equal(canSendStartReminder({ ...project, active: true }, morningWinter, 'start_day'), false));
  it('påverkar inte Pizzaregistret', () => assert.equal(canSendStartReminder({ ...project, site_brand: 'pizza' }, morningWinter, 'start_day'), false));
  it('kvällsregistrering efter kl. 14 får morgonpåminnelsen', () => assert.equal(canSendStartReminder({ ...project, start_date: '2026-11-09' }, new Date('2026-11-09T05:45:00Z'), 'start_day'), true));
  it('har en egen idempotensnyckel', () => assert.equal(startReminderKey('p1', '2026-11-02', 'start_day'), 'project-start-day-reminder-p1-2026-11-02'));
  it('kvällspåminnelsens biljett kan inte användas på morgonen', () => assert.equal(canSendStartReminder(project, morningWinter, 'day_before'), false));
});
