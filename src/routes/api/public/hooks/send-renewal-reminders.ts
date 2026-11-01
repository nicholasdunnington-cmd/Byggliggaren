import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import * as React from "react";
import { render } from "@react-email/components";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { TEMPLATES } from "@/lib/email-templates/registry";

const SITE_NAME = "Byggliggaren";
const SENDER_DOMAIN = "notify.byggliggaren.com";
const FROM_DOMAIN = "byggliggaren.com";
const TEMPLATE_NAME = "renewal-reminder";
const REMIND_DAYS = 3;
// Daily cron window: fire when current_period_end falls between today+2.5d and today+3.5d.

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

function formatSvDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("sv-SE", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function daysBetween(future: string, now: Date): number {
  const ms = new Date(future).getTime() - now.getTime();
  return Math.max(0, Math.round(ms / (1000 * 60 * 60 * 24)));
}

async function ensureUnsubscribeToken(email: string): Promise<string | null> {
  const { data: existing } = await (sb().from("email_unsubscribe_tokens") as any)
    .select("token, used_at")
    .eq("email", email)
    .maybeSingle();
  if (existing && !existing.used_at) return existing.token;
  if (existing && existing.used_at) return null; // suppressed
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

export const Route = createFileRoute("/api/public/hooks/send-renewal-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "send-renewal-reminders");
        if (denied) return denied;
        const now = new Date();
        const dayKey = (d: Date) => d.toISOString().slice(0, 10);
        // Remind 3 days before end_date, and again on the day it expires.
        const soonKey = dayKey(new Date(now.getTime() + REMIND_DAYS * 24 * 60 * 60 * 1000));
        const todayKey = dayKey(now);

        const { data: projectRows, error: projErr } = await (sb().from("projects") as any)
          .select("id, name, owner_id, end_date, active")
          .eq("active", true)
          .not("end_date", "is", null)
          .in("end_date", [soonKey, todayKey]);

        if (projErr) {
          console.error("end-date reminder project query error", projErr);
          return Response.json({ error: projErr.message }, { status: 500 });
        }

        const projects = (projectRows as Array<{
          id: string;
          name: string;
          owner_id: string;
          end_date: string;
        }>) ?? [];

        const template = TEMPLATES[TEMPLATE_NAME];
        if (!template) {
          return Response.json({ error: "template_missing" }, { status: 500 });
        }

        const results: Array<{ project_id: string; status: string; reason?: string }> = [];

        for (const project of projects) {
          const endKey = project.end_date.slice(0, 10);
          const phase = endKey === todayKey ? "expiry" : "soon";
          const stableMessageId = `end-date-reminder-${phase}-${project.id}-${endKey}`;


          // Idempotency: skip if we've already logged a send (any status except failed) for this id
          const { data: existingLog } = await (sb().from("email_send_log") as any)
            .select("status")
            .eq("message_id", stableMessageId)
            .maybeSingle();
          if (existingLog && existingLog.status !== "failed") {
            results.push({ project_id: project.id, status: "skipped", reason: "already_sent" });
            continue;
          }

          // Lookup owner email + name
          const { data: profile } = await (sb().from("profiles") as any)
            .select("email, full_name")
            .eq("id", project.owner_id)
            .maybeSingle();
          if (!profile?.email) {
            results.push({ project_id: project.id, status: "skipped", reason: "no_owner_email" });
            continue;
          }

          const recipient = (profile.email as string).toLowerCase();

          // Suppression check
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
            endDate: formatSvDate(project.end_date),
            daysLeft: phase === "expiry" ? 0 : daysBetween(project.end_date, now),
            manageUrl: `https://byggliggaren.com/projects/${project.id}`,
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
            console.error("Failed to enqueue renewal reminder", enqueueErr);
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
          dates: { soon: soonKey, expiry: todayKey },
        });
      },
    },
  },
});
