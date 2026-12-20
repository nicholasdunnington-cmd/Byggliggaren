import * as React from 'react'
import { render } from '@react-email/components'
import { parseEmailWebhookPayload } from '@lovable.dev/email-js'
import { WebhookError, verifyWebhookRequest } from '@lovable.dev/webhooks-js'
import { createClient } from '@supabase/supabase-js'
import { createFileRoute } from '@tanstack/react-router'
import { SignupEmail } from '@/lib/email-templates/signup'
import { InviteEmail } from '@/lib/email-templates/invite'
import { MagicLinkEmail } from '@/lib/email-templates/magic-link'
import { RecoveryEmail } from '@/lib/email-templates/recovery'
import { EmailChangeEmail } from '@/lib/email-templates/email-change'
import { ReauthenticationEmail } from '@/lib/email-templates/reauthentication'
import {
  RESTAURANT_AUTH_SUBJECTS,
  RESTAURANT_AUTH_TEMPLATES,
  isRestaurantAuthUrl,
} from '@/lib/email-templates/restaurant-auth'
import { EK_AUTH_SUBJECTS, EK_AUTH_TEMPLATES } from '@/lib/email-templates/entreprenadkoll-auth'
import { EK_MAIL_FROM_NAME, isEntreprenadkollAuthUrl } from '@/lib/email/entreprenadkoll-mail'
import { mailLoginLink } from '@/lib/app-links'
import { isReservedTestEmail } from '@/lib/test-email'
import { notificationBrandFromUrls } from '@/lib/admin-notification-rules'

const EMAIL_SUBJECTS: Record<string, string> = {
  signup: 'Bekräfta din e-postadress',
  invite: 'Du har blivit inbjuden till Byggliggaren',
  magiclink: 'Din inloggningslänk till Byggliggaren',
  recovery: 'Återställ ditt lösenord',
  email_change: 'Bekräfta din nya e-postadress',
  reauthentication: 'Din verifieringskod',
}

// Template mapping
const EMAIL_TEMPLATES: Record<string, React.ComponentType<any>> = {
  signup: SignupEmail,
  invite: InviteEmail,
  magiclink: MagicLinkEmail,
  recovery: RecoveryEmail,
  email_change: EmailChangeEmail,
  reauthentication: ReauthenticationEmail,
}

// Configuration
const SITE_NAME = "Byggliggaren"
const SENDER_DOMAIN = "notify.byggliggaren.com"
const ROOT_DOMAIN = "byggliggaren.com"
const FROM_DOMAIN = "byggliggaren.com"

function redactEmail(email: string | null | undefined): string {
  if (!email) return '***'
  const [localPart, domain] = email.split('@')
  if (!localPart || !domain) return '***'
  return `${localPart[0]}***@${domain}`
}

export const Route = createFileRoute("/lovable/email/auth/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.LOVABLE_API_KEY

        if (!apiKey) {
          console.error('LOVABLE_API_KEY not configured')
          return Response.json(
            { error: 'Server configuration error' },
            { status: 500 }
          )
        }

        // Verify signature + timestamp, then parse payload.
        let payload: any
        let run_id = ''
        try {
          const verified = await verifyWebhookRequest({
            req: request,
            secret: apiKey,
            parser: parseEmailWebhookPayload,
          })
          payload = verified.payload
          run_id = payload.run_id
        } catch (error) {
          if (error instanceof WebhookError) {
            switch (error.code) {
              case 'invalid_signature':
              case 'missing_timestamp':
              case 'invalid_timestamp':
              case 'stale_timestamp':
                console.error('Invalid webhook signature', { error: error.message })
                return Response.json(
                  { error: 'Invalid signature' },
                  { status: 401 }
                )
              case 'invalid_payload':
              case 'invalid_json':
                console.error('Invalid webhook payload', { error: error.message })
                return Response.json(
                  { error: 'Invalid webhook payload' },
                  { status: 400 }
                )
            }
          }

          console.error('Webhook verification failed', { error })
          return Response.json(
            { error: 'Invalid webhook payload' },
            { status: 400 }
          )
        }

        if (!run_id) {
          console.error('Webhook payload missing run_id')
          return Response.json(
            { error: 'Invalid webhook payload' },
            { status: 400 }
          )
        }

        if (payload.version !== '1') {
          console.error('Unsupported payload version', { version: payload.version, run_id })
          return Response.json(
            { error: `Unsupported payload version: ${payload.version}` },
            { status: 400 }
          )
        }

        // The email action type is in payload.data.action_type (e.g., "signup", "recovery")
        // payload.type is the hook event type ("auth")
        const emailType = payload.data.action_type
        console.log('Received auth event', {
          emailType,
          email_redacted: redactEmail(payload.data.email),
          run_id,
        })

        // Reserved test domains (example.com etc.) cannot receive mail and come from automated scanners:
        // no sign-in mail and no notice to the admin.
        if (isReservedTestEmail(payload.data.email)) {
          console.log('Skipped auth email to reserved test address', { emailType, run_id })
          return Response.json({ success: true, skipped: 'reserved_test_address' })
        }

        // Inloggningar som startade på Restaurangboken får egna, sakliga mejl med rätt logga.
        const isRestaurant = isRestaurantAuthUrl(payload.data.url) || isRestaurantAuthUrl(payload.data.redirect_to)
        // Entreprenadkoll likaså: egen gul mall och eget avsändarnamn, så att inget annat varumärke syns.
        const isEk = isEntreprenadkollAuthUrl(payload.data.url) || isEntreprenadkollAuthUrl(payload.data.redirect_to)
        const brandTemplates = isEk ? EK_AUTH_TEMPLATES : isRestaurant ? RESTAURANT_AUTH_TEMPLATES : undefined
        const brandSubjects = isEk ? EK_AUTH_SUBJECTS : isRestaurant ? RESTAURANT_AUTH_SUBJECTS : undefined
        const EmailTemplate = brandTemplates?.[emailType] ?? EMAIL_TEMPLATES[emailType]
        if (!EmailTemplate) {
          console.error('Unknown email type', { emailType, run_id })
          return Response.json(
            { error: `Unknown email type: ${emailType}` },
            { status: 400 }
          )
        }

        // Build template props from payload.data (HookData structure)
        const templateProps = {
          siteName: SITE_NAME,
          siteUrl: `https://${ROOT_DOMAIN}`,
          recipient: payload.data.email,
          // Byggliggarens inloggningsmejl länkar till den egna adressen så att telefonen kan öppna appen;
          // i webbläsaren leder länken vidare till samma inloggning som förut. Övriga sajter och mejltyper är orörda.
          confirmationUrl: isRestaurant || isEk ? payload.data.url : mailLoginLink(payload.data.url),
          token: payload.data.token,
          email: payload.data.email,
          oldEmail: payload.data.old_email,
          newEmail: payload.data.new_email,
        }

        // Render React Email to HTML and plain text
        const element = React.createElement(EmailTemplate, templateProps)
        const html = await render(element)
        const text = await render(element, { plainText: true })

        // Enqueue email for async processing by the dispatcher (process-email-queue).
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

        if (!supabaseUrl || !supabaseServiceKey) {
          console.error('Missing Supabase environment variables')
          return Response.json(
            { error: 'Server configuration error' },
            { status: 500 }
          )
        }

        const supabase = createClient(supabaseUrl, supabaseServiceKey)
        const messageId = crypto.randomUUID()

        // Log pending BEFORE enqueue so we have a record even if enqueue crashes
        await supabase.from('email_send_log').insert({
          message_id: messageId,
          template_name: emailType,
          recipient_email: payload.data.email,
          status: 'pending',
        })

        const { error: enqueueError } = await supabase.rpc('enqueue_email', {
          queue_name: 'auth_emails',
          payload: {
            run_id,
            message_id: messageId,
            to: payload.data.email,
            from: `${isEk ? EK_MAIL_FROM_NAME : SITE_NAME} <noreply@${FROM_DOMAIN}>`,
            sender_domain: SENDER_DOMAIN,
            subject: brandSubjects?.[emailType] || EMAIL_SUBJECTS[emailType] || 'Meddelande',
            html,
            text,
            purpose: 'transactional',
            label: emailType,
            queued_at: new Date().toISOString(),
          },
        })

        if (enqueueError) {
          console.error('Failed to enqueue auth email', { error: enqueueError, run_id, emailType })
          await supabase.from('email_send_log').insert({
            message_id: messageId,
            template_name: emailType,
            recipient_email: payload.data.email,
            status: 'failed',
            error_message: 'Failed to enqueue email',
          })
          return Response.json(
            { error: 'Failed to enqueue email' },
            { status: 500 }
          )
        }

        console.log('Auth email enqueued', {
          emailType,
          email_redacted: redactEmail(payload.data.email),
          run_id,
        })

        // On signup, also notify the admin (Nicholas). Fire-and-forget; do not fail the auth flow.
        if (emailType === 'signup') {
          // Shared enqueue helper adds the unsubscribe token the sender requires;
          // without it every signup notice was rejected and dead-lettered.
          try {
            const [{ queueTemplateEmail }, { ADMIN_NOTIFICATION_EMAIL }] = await Promise.all([
              import('@/lib/queue-email.server'),
              import('@/lib/admin-notification-rules'),
            ])
            await queueTemplateEmail({
              templateName: 'admin-notification',
              to: ADMIN_NOTIFICATION_EMAIL,
              idempotencyKey: `admin-signup-v2-${payload.data.email}`,
              templateData: {
                event: 'signup',
                siteBrand: isEk ? 'entreprenadkoll' : notificationBrandFromUrls([payload.data.url, payload.data.redirect_to]),
                userEmail: payload.data.email,
                createdAt: new Date().toISOString(),
              },
            })
          } catch (err) {
            console.error('Admin signup notification failed', { err })
          }
        }

        return Response.json({ success: true, queued: true })
      },
    },
  },
})
