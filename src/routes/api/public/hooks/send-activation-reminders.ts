import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import * as React from "react";
import { render } from "@react-email/components";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { TEMPLATES } from "@/lib/email-templates/registry";

const SITE_NAME = "Byggliggaren";
const SENDER_DOMAIN = "notify.byggliggaren.com";
const FROM_DOMAIN = "byggliggaren.com";
const TEMPLATE_NAME = "activation-reminder";

// Fire 24h after signup; window is 24h ± 12h so a daily cron catches each user once.
const REMIND_HOURS = 24;
const WINDOW_HALF_HOURS = 12;

let _sb: ReturnType<typeof createClient> | null = null;
function sb() {
  if (!_sb) {
    _sb = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
  }
  return _sb;
}

function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function ensureUnsubscribeToken(email: string): Promise<string | null> {
  const { data: existing } = await (sb().from("email_unsubscribe_tokens") as any)
    .select("token, used_at")
    .eq("email", email)
    .maybeSingle();
  if (existing && !existing.used_at) return existing.token;
  if (existing && existing.used_at) return null;
  const token = generateToken();
  await (sb().from("email_unsubscribe_tokens") as any).upsert(
    { token, email },
    { onConflict: "email", ignoreDuplicates: true },
  );
  const { data: stored } = await (sb().from("email_unsubscribe_tokens") as any)
    .select("token")
    .eq("email", email)
    .maybeSingle();
  return stored?.token ?? null;
}

export const Route = createFileRoute("/api/public/hooks/send-activation-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "send-activation-reminders");
        if (denied) return denied;
        const now = new Date();
        const target = new Date(now.getTime() - REMIND_HOURS * 60 * 60 * 1000);
        const windowStart = new Date(target.getTime() - WINDOW_HALF_HOURS * 60 * 60 * 1000);
        const windowEnd = new Date(target.getTime() + WINDOW_HALF_HOURS * 60 * 60 * 1000);

        // Optional manual override: { "email": "x@y.se" } sends to that user now, skipping the window.
        let forceEmail: string | null = null;
        try {
          const body = await request.json();
          if (body && typeof body.email === "string") forceEmail = body.email.trim().toLowerCase();
        } catch {
          // no body — normal cron run
        }

        // Find users who signed up in the window via auth.users -> profiles
        const { data: usersResp, error: usersErr } = await (sb().auth.admin as any).listUsers({
          page: 1,
          perPage: 1000,
        });
        if (usersErr) {
          console.error("activation-reminders listUsers error", usersErr);
          return Response.json({ error: usersErr.message }, { status: 500 });
        }

        const candidates = ((usersResp?.users ?? []) as Array<{
          id: string;
          email?: string | null;
          created_at?: string;
        }>).filter((u) => {
          if (!u.email) return false;
          if (forceEmail) return u.email.toLowerCase() === forceEmail;
          if (!u.created_at) return false;
          const t = new Date(u.created_at).getTime();
          return t >= windowStart.getTime() && t <= windowEnd.getTime();
        });

        const template = TEMPLATES[TEMPLATE_NAME];
        if (!template) {
          return Response.json({ error: "template_missing" }, { status: 500 });
        }

        const results: Array<{ user_id: string; status: string; reason?: string }> = [];

        for (const user of candidates) {
          const stableMessageId = `activation-reminder-${user.id}`;

          // Idempotency
          const { data: existingLog } = await (sb().from("email_send_log") as any)
            .select("status")
            .eq("message_id", stableMessageId)
            .maybeSingle();
          if (existingLog && existingLog.status !== "failed") {
            results.push({ user_id: user.id, status: "skipped", reason: "already_sent" });
            continue;
          }

          // Skip if user already has an activated project (active or paid)
          const { data: activeProjects } = await (sb().from("projects") as any)
            .select("id, active, stripe_subscription_id")
            .eq("owner_id", user.id)
            .or("active.eq.true,stripe_subscription_id.not.is.null")
            .limit(1);
          if (activeProjects && activeProjects.length > 0) {
            results.push({ user_id: user.id, status: "skipped", reason: "already_active" });
            continue;
          }

          const recipient = (user.email as string).toLowerCase();

          const { data: suppressed } = await (sb().from("suppressed_emails") as any)
            .select("id").eq("email", recipient).maybeSingle();
          if (suppressed) {
            results.push({ user_id: user.id, status: "suppressed" });
            continue;
          }

          const unsubscribeToken = await ensureUnsubscribeToken(recipient);
          if (!unsubscribeToken) {
            results.push({ user_id: user.id, status: "skipped", reason: "no_unsub_token" });
            continue;
          }

          const { data: profile } = await (sb().from("profiles") as any)
            .select("full_name")
            .eq("id", user.id)
            .maybeSingle();
          const firstName = (profile?.full_name as string | null)?.split(" ")[0] || undefined;

          const templateData = {
            firstName,
            ctaUrl: "https://byggliggaren.com/projects",
          };

          const element = React.createElement(template.component, templateData);
          const html = await render(element);
          const text = await render(element, { plainText: true });
          const subject = typeof template.subject === "function"
            ? template.subject(templateData)
            : template.subject;

          await (sb().from("email_send_log") as any).insert({
            message_id: stableMessageId,
            template_name: TEMPLATE_NAME,
            recipient_email: recipient,
            status: "pending",
          });

          const { error: enqueueErr } = await (sb().rpc as any)("enqueue_email", {
            queue_name: "transactional_emails",
            payload: {
              message_id: stableMessageId,
              to: recipient,
              from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
              sender_domain: SENDER_DOMAIN,
              subject,
              html,
              text,
              purpose: "transactional",
              label: TEMPLATE_NAME,
              idempotency_key: stableMessageId,
              unsubscribe_token: unsubscribeToken,
              queued_at: new Date().toISOString(),
            },
          });

          if (enqueueErr) {
            console.error("Failed to enqueue activation reminder", enqueueErr);
            await (sb().from("email_send_log") as any).insert({
              message_id: stableMessageId,
              template_name: TEMPLATE_NAME,
              recipient_email: recipient,
              status: "failed",
              error_message: "Failed to enqueue",
            });
            results.push({ user_id: user.id, status: "enqueue_failed" });
            continue;
          }

          results.push({ user_id: user.id, status: "queued" });
        }

        return Response.json({
          checked: candidates.length,
          results,
          window: { start: windowStart.toISOString(), end: windowEnd.toISOString() },
        });
      },
    },
  },
});
