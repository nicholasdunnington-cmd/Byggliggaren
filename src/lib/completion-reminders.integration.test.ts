import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { createClient } from '@supabase/supabase-js';

it('reminder dates are readable only by project admins and not writable by browser clients', { skip: process.env.QUALITY_INTEGRATION_TEST !== '1' }, async () => {
  const config = readFileSync('.env', 'utf8');
  const get = (key: string) => config.match(new RegExp(`^${key}=["']?([^"'\\n]+)`, 'm'))?.[1];
  const url = get('VITE_SUPABASE_URL');
  const key = get('VITE_SUPABASE_PUBLISHABLE_KEY');
  assert.ok(url && key);
  const anon = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const anonymousRead = await anon.from('worker_completion_reminders').select('*');
  assert.ok(anonymousRead.error || anonymousRead.data?.length === 0);
  const minted = JSON.parse(readFileSync(`${homedir()}/.cache/lovable-auth/session.json`, 'utf8'));
  const owner = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${minted.session.access_token}` } } });
  const projectId = '8e23056d-a490-46b0-90a0-ea9d1c7b8ccc';
  const result = await owner.from('worker_completion_reminders').select('employee_id,last_reminded_at').eq('project_id', projectId);
  assert.equal(result.error, null);
  const fake = { project_id: projectId, employee_id: '00000000-0000-0000-0000-000000000001', last_reminded_at: '2026-11-06T06:09:00Z' };
  assert.ok((await owner.from('worker_completion_reminders').upsert(fake)).error);
  assert.ok((await anon.from('worker_completion_reminders').upsert(fake)).error);
  const reminder = result.data?.find(row => row.employee_id === 'd4414301-bd5e-46c2-9962-2df5d8c03754');
  assert.ok(reminder, 'Run the real worker reminder flow before testing immutable browser access');
  await owner.from('worker_completion_reminders').delete().eq('project_id', projectId).eq('employee_id', reminder.employee_id);
  const retained = await owner.from('worker_completion_reminders').select('last_reminded_at').eq('project_id', projectId).eq('employee_id', reminder.employee_id).single();
  assert.equal(retained.data?.last_reminded_at, reminder.last_reminded_at);
});