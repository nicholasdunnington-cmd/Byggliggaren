import * as React from 'react'
import { render } from '@react-email/components'
import { createClient } from '@supabase/supabase-js'
import { createFileRoute } from '@tanstack/react-router'
import { TEMPLATES } from '@/lib/email-templates/registry'
import { canSendStartReminder, reminderDay, startReminderKey } from '@/lib/project-start-reminder'

function token() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

export const Route = createFileRoute('/api/public/hooks/send-project-start-reminders')({
  server: { handlers: { POST: async ({ request }) => {
    if (!request.headers.get('authorization')?.startsWith('Bearer ')) return Response.json({ error: 'Unauthorized' }, { status: 401 })
    const now = new Date(); const day = reminderDay(now)
    if (!day) return Response.json({ checked: 0, reason: 'outside_window' })
    const sb = createClient(process.env['SUPABASE_URL']!, process.env['SUPABASE_SERVICE_ROLE_KEY']!)
    const { data: projects, error } = await sb.from('projects').select('id, name, owner_id, start_date, active, site_brand, stripe_subscription_id')
      .eq('start_date', day).eq('active', false).is('stripe_subscription_id', null).eq('site_brand', 'byggliggaren')
    if (error) return Response.json({ error: 'Project lookup failed' }, { status: 500 })
    const template = TEMPLATES['project-start-reminder']; const results: string[] = []
    for (const project of projects ?? []) {
      if (!project.start_date || !canSendStartReminder(project, now)) continue
      const { data: profile } = await sb.from('profiles').select('email, full_name').eq('id', project.owner_id).maybeSingle()
      const to = profile?.email?.trim().toLowerCase(); if (!to || !template) continue
      let { data: unsub } = await sb.from('email_unsubscribe_tokens').select('token, used_at').eq('email', to).maybeSingle()
      if (!unsub) { await sb.from('email_unsubscribe_tokens').upsert({ email: to, token: token() }, { onConflict: 'email', ignoreDuplicates: true }); ({ data: unsub } = await sb.from('email_unsubscribe_tokens').select('token, used_at').eq('email', to).maybeSingle()) }
      if (!unsub?.token || unsub.used_at) continue
      const key = startReminderKey(project.id, project.start_date)
      const data = { firstName: profile?.full_name?.split(' ')[0], projectName: project.name,
        startDate: new Date(`${project.start_date}T12:00:00Z`).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm' }),
        ctaUrl: `https://byggliggaren.com/login?redirect=${encodeURIComponent(`/projects/${project.id}`)}` }
      const element = React.createElement(template.component, data)
      const payload = { message_id: key, to, from: template.from, sender_domain: 'notify.byggliggaren.com', subject: typeof template.subject === 'function' ? template.subject(data) : template.subject,
        html: await render(element), text: await render(element, { plainText: true }), purpose: 'transactional', label: 'project-start-reminder', idempotency_key: key, unsubscribe_token: unsub.token, queued_at: new Date().toISOString() }
      const { data: queued, error: qErr } = await sb.rpc('enqueue_project_start_reminder' as never, { p_project_id: project.id, p_payload: payload } as never)
      results.push(qErr ? 'failed' : queued ? 'queued' : 'skipped')
    }
    return Response.json({ checked: projects?.length ?? 0, results })
  } } },
})