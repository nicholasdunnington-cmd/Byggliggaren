import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import * as React from "react";
import { render } from "@react-email/components";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { TEMPLATES } from "@/lib/email-templates/registry";
import { sendRestaurantAppReminders } from "@/lib/restaurant-app-reminder.server";

const SITE_NAME = "Byggliggaren";
const SENDER_DOMAIN = "notify.byggliggaren.com";
const FROM_DOMAIN = "byggliggaren.com";
const TEMPLATE_NAME = "project-activation-reminder";

// Fire 48h after project creation. Daily window ± 12h so a daily cron catches
// each project once.
const REMIND_HOURS = 48;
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

export const Route = createFileRoute("/api/public/hooks/send-project-activation-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "send-project-activation-reminders");
        if (denied) return denied;
        const now = new Date();
        // Restaurangbokens appmejl dagen efter start delar den här dagliga körningen; ett fel där
        // får aldrig stoppa aktiveringspåminnelserna.
        let appReminders: { checked: number; queued: number } | { error: string };
        try {
          appReminders = await sendRestaurantAppReminders(now);
        } catch (err) {
          console.error("restaurant app reminders failed", err);
          appReminders = { error: "failed" };
        }
        const target = new Date(now.getTime() - REMIND_HOURS * 60 * 60 * 1000);
        const windowStart = new Date(target.getTime() - WINDOW_HALF_HOURS * 60 * 60 * 1000);
        const windowEnd = new Date(target.getTime() + WINDOW_HALF_HOURS * 60 * 60 * 1000);

        const { data: projectRows, error: projErr } = await (sb().from("projects") as any)
          .select("id, name, owner_id, created_at, active")
          .eq("active", false)
          // Extra verksamhetsställen aktiveras via huvudverksamheten.
          .is("parent_project_id", null)
          .gte("created_at", windowStart.toISOString())
          .lte("created_at", windowEnd.toISOString());

        if (projErr) {
          console.error("project-activation-reminders query error", projErr);
          return Response.json({ error: projErr.message }, { status: 500 });
        }

        const projects = (projectRows as Array<{
          id: string;
          name: string;
          owner_id: string;
          created_at: string;
        }>) ?? [];

        const template = TEMPLATES[TEMPLATE_NAME];
        if (!template) {
          return Response.json({ error: "template_missing" }, { status: 500 });
        }

        const results: Array<{ project_id: string; status: string; reason?: string }> = [];

        for (const project of projects) {
          const stableMessageId = `project-activation-reminder-${project.id}`;

          // Idempotency
          const { data: existingLog } = await (sb().from("email_send_log") as any)
            .select("status")
            .eq("message_id", stableMessageId)
            .maybeSingle();
          if (existingLog && existingLog.status !== "failed") {
            results.push({ project_id: project.id, status: "skipped", reason: "already_sent" });
            continue;
          }

          // Re-check current state: never remind about a project that is active
          // (or has a subscription), even if it changed since the query.
          const { data: current } = await (sb().from("projects") as any)
            .select("active, stripe_subscription_id")
            .eq("id", project.id)
            .maybeSingle();
          if (!current || current.active || current.stripe_subscription_id) {
            results.push({ project_id: project.id, status: "skipped", reason: "already_active" });
            continue;
          }

          // Skip if the owner has any other active project
          const { data: ownerActive } = await (sb().from("projects") as any)
            .select("id")
            .eq("owner_id", project.owner_id)
            .eq("active", true)
            .limit(1);
          if (ownerActive && ownerActive.length > 0) {
            results.push({ project_id: project.id, status: "skipped", reason: "owner_has_active" });
            continue;
          }

          // Owner email
          const { data: profile } = await (sb().from("profiles") as any)
            .select("email, full_name")
            .eq("id", project.owner_id)
            .maybeSingle();
          if (!profile?.email) {
            results.push({ project_id: project.id, status: "skipped", reason: "no_owner_email" });
            continue;
          }

          const recipient = (profile.email as string).toLowerCase();

          const { data: suppressed } = await (sb().from("suppressed_emails") as any)
            .select("id").eq("email", recipient).maybeSingle();
          if (suppressed) {
            results.push({ project_id: project.id, status: "suppressed" });
            continue;
          }

          const unsubscribeToken = await ensureUnsubscribeToken(recipient);
          if (!unsubscribeToken) {
            results.push({ project_id: project.id, status: "skipped", reason: "no_unsub_token" });
            continue;
          }

          const firstName = (profile.full_name as string | null)?.split(" ")[0] || undefined;
          const templateData = {
            firstName,
            projectName: project.name,
            ctaUrl: "https://byggliggaren.com/projekt",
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
            console.error("Failed to enqueue project activation reminder", enqueueErr);
            await (sb().from("email_send_log") as any).insert({
              message_id: stableMessageId,
              template_name: TEMPLATE_NAME,
              recipient_email: recipient,
              status: "failed",
              error_message: "Failed to enqueue",
            });
            results.push({ project_id: project.id, status: "enqueue_failed" });
            continue;
          }

          results.push({ project_id: project.id, status: "queued" });
        }

        return Response.json({
          checked: projects.length,
          results,
          appReminders,
          window: { start: windowStart.toISOString(), end: windowEnd.toISOString() },
        });
      },
    },
  },
});
