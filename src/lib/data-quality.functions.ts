import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { personMissing, companyMissing, projectMissing, workerCompletionView, completionDecision } from './data-quality';
import { fetchAnalyticsRows } from './analytics-pagination';
import { cardNumberMissing, requiresCardNumber } from './id-card-number';

const workerInput = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/), employeeId: z.string().uuid() });
async function resolveWorker(token: string, employeeId: string) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const { data: project } = await sb.from('projects').select('id,active,site_brand').eq('qr_token', token).maybeSingle();
  if (!project?.active || project.site_brand !== 'byggliggaren') throw new Error('Projektet är inte tillgängligt');
  const { checkedInWorker } = await import('./worker-access.server');
  if (!await checkedInWorker(project.id, employeeId)) throw new Error('Checka in på denna enhet först');
  const { data: person, error } = await sb.from('employees').select('id,name,personal_number,companies!inner(project_id)').eq('id', employeeId).eq('companies.project_id', project.id).maybeSingle();
  if (error || !person) throw new Error('Personen tillhör inte projektet');
  return { sb, project, person };
}
export const getWorkerCompletion = createServerFn({ method: 'POST' }).inputValidator(workerInput).handler(async ({ data }) => {
  const { sb, person } = await resolveWorker(data.token, data.employeeId);
  const { data: pending, error } = await sb.from('worker_completion_requests').select('id').eq('employee_id', person.id).eq('status', 'pending').maybeSingle();
  if (error) throw new Error('Kunde inte kontrollera uppgifterna');
  return workerCompletionView(person, Boolean(pending));
});
export const recordWorkerCompletionReminder = createServerFn({ method: 'POST' }).inputValidator(workerInput).handler(async ({ data }) => {
  const { sb, project, person } = await resolveWorker(data.token, data.employeeId);
  if (!personMissing(person).length) return { recorded: false };
  const { error } = await sb.from('worker_completion_reminders').upsert({ project_id: project.id, employee_id: person.id, last_reminded_at: new Date().toISOString() }, { onConflict: 'project_id,employee_id' });
  if (error) throw new Error('Kunde inte registrera påminnelsen');
  return { recorded: true };
});
export const submitWorkerCompletion = createServerFn({ method: 'POST' }).inputValidator(workerInput.extend({ name: z.string().trim().min(1).max(200), identity: z.string().trim().max(50) })).handler(async ({ data }) => {
  const { sb, project, person } = await resolveWorker(data.token, data.employeeId);
  if (!personMissing(person).length) throw new Error('Uppgifterna är redan kompletterade');
  const decision = completionDecision(person, data);
  if (decision.direct) {
    // Employees are referenced by id from every check-in, so the completed details also appear throughout the project's historical time log.
    const { error: updateError } = await sb.from('employees').update(decision.update).eq('id', person.id);
    if (updateError) throw new Error('Kunde inte spara kompletteringen');
    await sb.from('worker_completion_requests').insert({ project_id: project.id, employee_id: person.id, proposed_name: data.name, proposed_identity: data.identity, status: 'approved', reviewed_at: new Date().toISOString() });
    return { ok: true, applied: true };
  }
  const { error } = await sb.from('worker_completion_requests').insert({ project_id: project.id, employee_id: person.id, proposed_name: data.name, proposed_identity: data.identity });
  if (error) throw new Error(error.code === '23505' ? 'Ett förslag väntar redan på granskning' : 'Kunde inte spara kompletteringen');
  return { ok: true, applied: false };
});
export const getProjectQuality = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ projectId: z.string().uuid() })).handler(async ({ data, context }) => {
  const sb = context.supabase;
  const { data: allowed, error: permissionError } = await sb.rpc('is_project_attendance_admin', { _user: context.userId, _project: data.projectId });
  if (permissionError || allowed !== true) throw new Error('Endast projektadministratörer har behörighet');
  const { data: project, error } = await sb.from('projects').select('name,address,city,byggherre,byggherre_org_nr,huvudentreprenor,org_nr,skv_id,site_brand,industry,card_number_required').eq('id', data.projectId).single();
  if (error || project.site_brand !== 'byggliggaren') throw new Error('Projektet är inte tillgängligt');
  const [people, companies, requests, reminders, registry] = await Promise.all([
    fetchAnalyticsRows<any>((from, to) => sb.from('employees').select('id,name,personal_number,id_card_number,companies!inner(name,project_id)').eq('companies.project_id', data.projectId).order('id').range(from,to)),
    fetchAnalyticsRows<any>((from, to) => sb.from('companies').select('id,name,org_nr').eq('project_id', data.projectId).order('id').range(from,to)),
    fetchAnalyticsRows<any>((from, to) => sb.from('worker_completion_requests').select('id,employee_id,proposed_name,proposed_identity,created_at').eq('project_id', data.projectId).eq('status','pending').order('id').range(from,to)),
    fetchAnalyticsRows<{ employee_id: string; last_reminded_at: string }>((from, to) => sb.from('worker_completion_reminders').select('employee_id,last_reminded_at').eq('project_id', data.projectId).order('employee_id').range(from,to)),
    fetchAnalyticsRows<{ company_id: string; status: string; warnings: string[] }>((from, to) => sb.from('company_registry_checks').select('company_id,status,warnings').eq('project_id', data.projectId).order('company_id').range(from,to)),
  ]);
  const registryByCompany = new Map(registry.data.map(r => [r.company_id, r]));
  const registryMissing = (id: string) => { const r = registryByCompany.get(id); return !r ? [] : r.status === 'warning' ? r.warnings.map(w => `Företagsregistret: ${w}`) : r.status === 'not_found' ? ['Företagsregistret: org.nr hittades inte'] : []; };
  // The project's own card-number requirement is an admin remark only; workers are never reminded or blocked for it.
  const cardRequired = requiresCardNumber(project);
  const reminderByEmployee = new Map(reminders.data.map(r => [r.employee_id, r.last_reminded_at]));
  return { projectMissing: projectMissing(project), people: people.data.map(p => ({ id: p.id as string, name: p.name as string, company: p.companies.name as string, missing: [...personMissing(p), ...cardNumberMissing(cardRequired, p.id_card_number)], lastRemindedAt: reminderByEmployee.get(p.id) ?? null })).filter(p => p.missing.length), companies: companies.data.map(c => ({ id: c.id as string, name: c.name as string, missing: [...companyMissing(c), ...registryMissing(c.id as string)] })).filter(c => c.missing.length), requests: requests.data as { id: string; employee_id: string; proposed_name: string; proposed_identity: string; created_at: string }[] };
});
export const reviewWorkerCompletion = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ requestId: z.string().uuid(), approve: z.boolean() })).handler(async ({ data, context }) => {
  const { error } = await context.supabase.rpc('review_worker_completion', { _request: data.requestId, _approve: data.approve });
  if (error) throw new Error('Kunde inte granska kompletteringen. Kontrollera din projektbehörighet.');
  return { ok: true };
});