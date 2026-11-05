import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { createClient } from '@supabase/supabase-js';

it('kompletteringsförslag kräver projektbehörighet och nekar direktändring', { skip: process.env.QUALITY_INTEGRATION_TEST !== '1' }, async () => {
  const config = readFileSync('.env', 'utf8');
  const get = (key: string) => config.match(new RegExp(`^${key}=["']?([^"'\\n]+)`, 'm'))?.[1];
  const url = get('VITE_SUPABASE_URL'); const key = get('VITE_SUPABASE_PUBLISHABLE_KEY');
  assert.ok(url && key);
  const anon = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  assert.ok((await anon.from('worker_completion_requests').select('id')).error);
  assert.ok((await anon.rpc('review_worker_completion', { _request: '00000000-0000-0000-0000-000000000001', _approve: true })).error);
  const minted = JSON.parse(readFileSync(`${homedir()}/.cache/lovable-auth/session.json`, 'utf8'));
  const owner = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${minted.session.access_token}` } } });
  assert.equal((await owner.rpc('is_project_attendance_admin', { _user: minted.session.user.id, _project: '8e23056d-a490-46b0-90a0-ea9d1c7b8ccc' })).data, true);
  assert.equal((await owner.rpc('is_project_attendance_admin', { _user: '00000000-0000-0000-0000-000000000001', _project: '8e23056d-a490-46b0-90a0-ea9d1c7b8ccc' })).data, false);
  assert.ok((await owner.from('worker_completion_requests').update({ status: 'approved' }).eq('id', '00000000-0000-0000-0000-000000000001')).error);
  assert.ok((await owner.rpc('review_worker_completion', { _request: '00000000-0000-0000-0000-000000000001', _approve: true })).error);
});