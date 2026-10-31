import * as React from 'react'
import { render } from '@react-email/components'
import { createClient } from '@supabase/supabase-js'
import { createFileRoute } from '@tanstack/react-router'
import { TEMPLATES } from '@/lib/email-templates/registry'
import { canNotifyRestaurantShift } from '@/lib/restaurant-settings'
import { canSendStartReminder, startReminderKey } from '@/lib/project-start-reminder'
import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'

// Configuration baked in at scaffold time
const SITE_NAME = "Byggliggaren"
// SENDER_DOMAIN is the verified sender subdomain FQDN (e.g., "notify.example.com").
// It MUST match the subdomain delegated to Lovable's nameservers. NEVER use the root domain.
const SENDER_DOMAIN = "notify.byggliggaren.com"
// FROM_DOMAIN is the domain shown in the From: header (e.g., "example.com").
// Can be the root domain when display_from_root is enabled — this is cosmetic only.
const FROM_DOMAIN = "byggliggaren.com"

function redactEmail(email: string | null | undefined): string {
  if (!email) return '***'
  const [localPart, domain] = email.split('@')
  if (!localPart || !domain) return '***'
  return `${localPart[0]}***@${domain}`
}

// Generate a cryptographically random 32-byte hex token
function generateToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export const Route = createFileRoute("/lovable/email/transactional/send")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

        if (!supabaseUrl || !supabaseServiceKey) {
          console.error('Missing required environment variables')
          return Response.json(
            { error: 'Server configuration error' },
            { status: 500 }
          )
        }

        // Verify the caller has a valid Supabase auth token.
        // In TanStack, there is no Supabase gateway — we validate the JWT ourselves.
        const authHeader = request.headers.get('Authorization')
        if (!authHeader?.startsWith('Bearer ')) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const token = authHeader.slice('Bearer '.length).trim()
        const supabase = createClient(supabaseUrl, supabaseServiceKey)
        const supplied = new TextEncoder().encode(token)
        const expected = new TextEncoder().encode(supabaseServiceKey)
        const scheduler = supplied.length === expected.length && timingSafeEqual(supplied, expected)
        const auth = scheduler ? null : await supabase.auth.getUser(token)
        const user = auth?.data.user
        if (!scheduler && (auth?.error || !user)) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Parse request body
        let templateName: string
        let recipientEmail: string
        let idempotencyKey: string
        let messageId: string
        let templateData: Record<string, any> = {}
        let delaySeconds = 0
        try {
          const body = await request.json()
          templateName = body.templateName || body.template_name
          recipientEmail = body.recipientEmail || body.recipient_email
          messageId = crypto.randomUUID()
          idempotencyKey = body.idempotencyKey || body.idempotency_key || messageId
          if (body.templateData && typeof body.templateData === 'object') {
            templateData = body.templateData
          }
          const rawDelay = Number(body.delaySeconds ?? body.delay_seconds ?? 0)
          if (Number.isFinite(rawDelay) && rawDelay > 0) {
            // Cap at 30 days to avoid absurd schedules
            delaySeconds = Math.min(Math.floor(rawDelay), 30 * 24 * 60 * 60)
          }
        } catch {
          return Response.json(
            { error: 'Invalid JSON in request body' },
            { status: 400 }
          )
        }

        if (!templateName) {
          return Response.json(
            { error: 'templateName is required' },
            { status: 400 }
          )
        }

        // 1. Look up template from registry (early — needed to resolve recipient)
        const template = TEMPLATES[templateName]

        if (!template) {
          console.error('Template not found in registry', { templateName })
          return Response.json(
            {
              error: `Template '${templateName}' not found. Available: ${Object.keys(TEMPLATES).join(', ')}`,
            },
            { status: 404 }
          )
        }

        // Resolve effective recipient: template-level `to` takes precedence over
        // the caller-provided recipientEmail. This allows notification templates
        // to always send to a fixed address (e.g., site owner from env var).
        let effectiveRecipient = template.to || recipientEmail

        // Trusted scheduler only; never accept caller-selected recipient/content.
        if (scheduler && templateName !== 'project-start-reminder') return Response.json({ error: 'Forbidden' }, { status: 403 })
        if (templateName === 'project-start-reminder') {
          if (!scheduler) return Response.json({ error: 'Forbidden' }, { status: 403 })
          const parsed = z.object({ projectId: z.string().uuid() }).safeParse(templateData)
          if (!parsed.success) return Response.json({ error: 'Invalid project' }, { status: 400 })
          const { data: project, error } = await supabase.from('projects')
            .select('id, name, owner_id, start_date, active, site_brand, stripe_subscription_id').eq('id', parsed.data.projectId).maybeSingle()
          if (error) return Response.json({ error: 'Project lookup failed' }, { status: 500 })
          if (!project || !canSendStartReminder(project, new Date())) return Response.json({ success: false, reason: 'not_due_or_active' })
          const { data: profile, error: profileError } = await supabase.from('profiles').select('email, full_name').eq('id', project.owner_id).maybeSingle()
          if (profileError) return Response.json({ error: 'Owner lookup failed' }, { status: 500 })
          if (!profile?.email || !project.start_date) return Response.json({ success: false, reason: 'missing_owner_email' })
          effectiveRecipient = profile.email.trim().toLowerCase()
          idempotencyKey = startReminderKey(project.id, project.start_date)
          messageId = idempotencyKey
          delaySeconds = 0
          templateData = { projectId: project.id, firstName: profile.full_name?.split(' ')[0], projectName: project.name,
            startDate: new Date(`${project.start_date}T12:00:00Z`).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm' }),
            ctaUrl: `https://byggliggaren.com/login?redirect=${encodeURIComponent(`/projects/${project.id}`)}` }
        }

        // A schedule notification is an expected event for one employee, not a
        // caller-chosen address. Resolve its recipient and content on the server.
        if (templateName === 'restaurant-shift-published') {
          if (!user) return Response.json({ error: 'Forbidden' }, { status: 403 })
          const shiftId = templateData.shiftId
          if (typeof shiftId !== 'string') return Response.json({ error: 'shiftId required' }, { status: 400 })
          const { data: shift } = await supabase.from('shifts').select('*, employees(name, email, companies(project_id)), projects(name, site_brand, scheduling_enabled)').eq('id', shiftId).single()
          if (!shift || !shift.published || shift.projects?.site_brand !== 'personalloggen' || shift.projects?.scheduling_enabled === false || shift.employees?.companies?.project_id !== shift.project_id) {
            return Response.json({ error: 'Invalid publication' }, { status: 403 })
          }
          const { data: allowed, error: permissionError } = await supabase.rpc('is_project_member', { _user: user.id, _project: shift.project_id })
          if (permissionError || !canNotifyRestaurantShift(shift.projects, shift.published, Boolean(allowed))) return Response.json({ error: 'Forbidden' }, { status: 403 })
          recipientEmail = shift.employees?.email?.trim().toLowerCase() || ''
          if (!recipientEmail) return Response.json({ success: false, reason: 'missing_employee_email' })
          templateData = { employeeName: shift.employees?.name, projectName: shift.projects?.name, date: shift.shift_date, start: shift.start_time.slice(0, 5), end: shift.end_time.slice(0, 5) }
          idempotencyKey = `restaurant-shift-published-${shift.id}`
        }

        if (templateName === 'restaurant-shift-published') effectiveRecipient = recipientEmail

        if (!effectiveRecipient) {
          return Response.json(
            {
              error: 'recipientEmail is required (unless the template defines a fixed recipient)',
            },
            { status: 400 }
          )
        }

        // 2. Check suppression list (fail-closed: if we can't verify, don't send)
        const { data: suppressed, error: suppressionError } = await supabase
          .from('suppressed_emails')
          .select('id')
          .eq('email', effectiveRecipient.toLowerCase())
          .maybeSingle()

        if (suppressionError) {
          console.error('Suppression check failed — refusing to send', {
            error: suppressionError,
            recipient_redacted: redactEmail(effectiveRecipient),
          })
          return Response.json(
            { error: 'Failed to verify suppression status' },
            { status: 500 }
          )
        }

        if (suppressed) {
          // Log the suppressed attempt
          await supabase.from('email_send_log').insert({
            message_id: messageId,
            template_name: templateName,
            recipient_email: effectiveRecipient,
            status: 'suppressed',
          })

          console.log('Email suppressed', {
            templateName,
            recipient_redacted: redactEmail(effectiveRecipient),
          })
          return Response.json({ success: false, reason: 'email_suppressed' })
        }

        // 3. Get or create unsubscribe token (one token per email address)
        const normalizedEmail = effectiveRecipient.toLowerCase()
        let unsubscribeToken: string

        // Check for existing token for this email
        const { data: existingToken, error: tokenLookupError } = await supabase
          .from('email_unsubscribe_tokens')
          .select('token, used_at')
          .eq('email', normalizedEmail)
          .maybeSingle()

        if (tokenLookupError) {
          console.error('Token lookup failed', {
            error: tokenLookupError,
            email_redacted: redactEmail(normalizedEmail),
          })
          await supabase.from('email_send_log').insert({
            message_id: messageId,
            template_name: templateName,
            recipient_email: effectiveRecipient,
            status: 'failed',
            error_message: 'Failed to look up unsubscribe token',
          })
          return Response.json(
            { error: 'Failed to prepare email' },
            { status: 500 }
          )
        }

        if (existingToken && !existingToken.used_at) {
          // Reuse existing unused token
          unsubscribeToken = existingToken.token
        } else if (!existingToken) {
          // Create new token — upsert handles concurrent inserts gracefully
          unsubscribeToken = generateToken()
          const { error: tokenError } = await supabase
            .from('email_unsubscribe_tokens')
            .upsert(
              { token: unsubscribeToken, email: normalizedEmail },
              { onConflict: 'email', ignoreDuplicates: true }
            )

          if (tokenError) {
            console.error('Failed to create unsubscribe token', {
              error: tokenError,
            })
            await supabase.from('email_send_log').insert({
              message_id: messageId,
              template_name: templateName,
              recipient_email: effectiveRecipient,
              status: 'failed',
              error_message: 'Failed to create unsubscribe token',
            })
            return Response.json(
              { error: 'Failed to prepare email' },
              { status: 500 }
            )
          }

          // If another request raced us, our upsert was silently ignored.
          // Re-read to get the actual stored token.
          const { data: storedToken, error: reReadError } = await supabase
            .from('email_unsubscribe_tokens')
            .select('token')
            .eq('email', normalizedEmail)
            .maybeSingle()

          if (reReadError || !storedToken) {
            console.error('Failed to read back unsubscribe token after upsert', {
              error: reReadError,
              email_redacted: redactEmail(normalizedEmail),
            })
            await supabase.from('email_send_log').insert({
              message_id: messageId,
              template_name: templateName,
              recipient_email: effectiveRecipient,
              status: 'failed',
              error_message: 'Failed to confirm unsubscribe token storage',
            })
            return Response.json(
              { error: 'Failed to prepare email' },
              { status: 500 }
            )
          }
          unsubscribeToken = storedToken.token
        } else {
          // Token exists but is already used — email should have been caught by suppression check above.
          // This is a safety fallback; log and skip sending.
          console.warn('Unsubscribe token already used but email not suppressed', {
            email_redacted: redactEmail(normalizedEmail),
          })
          await supabase.from('email_send_log').insert({
            message_id: messageId,
            template_name: templateName,
            recipient_email: effectiveRecipient,
            status: 'suppressed',
            error_message:
              'Unsubscribe token used but email missing from suppressed list',
          })
          return Response.json({ success: false, reason: 'email_suppressed' })
        }

        // 4. Render React Email template to HTML and plain text
        const element = React.createElement(template.component, templateData)
        let html = await render(element)
        const plainText = await render(element, { plainText: true })

        // Rewrite site links through the click tracker so we can see if the
        // recipient actually visited the site because of the email.
        html = html.replace(
          /href="(https:\/\/(?:www\.)?byggliggaren\.com[^"]*)"/g,
          (match, url: string) => {
            if (url.includes('/api/public/email/') || url.includes('/unsubscribe')) return match
            return `href="https://byggliggaren.com/api/public/email/click/${messageId}?u=${encodeURIComponent(url)}"`
          },
        )

        // Inject a 1x1 open-tracking pixel before </body>
        const trackingPixel = `<img src="https://byggliggaren.com/api/public/email/open/${messageId}.gif" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;" />`
        if (html.includes('</body>')) {
          html = html.replace('</body>', `${trackingPixel}</body>`)
        } else {
          html = `${html}${trackingPixel}`
        }

        // Resolve subject — supports static string or dynamic function
        const resolvedSubject =
          typeof template.subject === 'function'
            ? template.subject(templateData)
            : template.subject

        // 5. Enqueue the pre-rendered email for async processing by the dispatcher.
        // The dispatcher (process-email-queue) handles sending, retries, and rate-limit backoff.

        // Log pending BEFORE enqueue so we have a record even if enqueue crashes
        if (templateName !== 'project-start-reminder') await supabase.from('email_send_log').insert({
          message_id: messageId,
          template_name: templateName,
          recipient_email: effectiveRecipient,
          status: 'pending',
        })

        const payload = {
            message_id: messageId,
            to: effectiveRecipient,
            from: template.from || `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
            sender_domain: SENDER_DOMAIN,
            subject: resolvedSubject,
            html,
            text: plainText,
            purpose: 'transactional',
            label: templateName,
            idempotency_key: idempotencyKey,
            unsubscribe_token: unsubscribeToken,
            queued_at: new Date(Date.now() + delaySeconds * 1000).toISOString(),
        }
        const enqueueResult = templateName === 'project-start-reminder'
          ? await supabase.rpc('enqueue_project_start_reminder', { p_project_id: templateData.projectId, p_payload: payload })
          : await supabase.rpc('enqueue_email', {
          queue_name: 'transactional_emails',
          delay_seconds: delaySeconds,
          payload,
        })
        const { error: enqueueError } = enqueueResult
        if (!enqueueError && templateName === 'project-start-reminder' && enqueueResult.data === false) return Response.json({ success: false, reason: 'already_queued_or_active' })

        if (enqueueError) {
          console.error('Failed to enqueue email', {
            error: enqueueError,
            templateName,
            recipient_redacted: redactEmail(effectiveRecipient),
          })

          await supabase.from('email_send_log').insert({
            message_id: messageId,
            template_name: templateName,
            recipient_email: effectiveRecipient,
            status: 'failed',
            error_message: 'Failed to enqueue email',
          })

          return Response.json(
            { error: 'Failed to enqueue email' },
            { status: 500 }
          )
        }

        console.log('Transactional email enqueued', {
          templateName,
          recipient_redacted: redactEmail(effectiveRecipient),
        })

        return Response.json({ success: true, queued: true })
      },
    },
  },
})
