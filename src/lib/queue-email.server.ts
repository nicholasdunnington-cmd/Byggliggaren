import * as React from "react";
import { render } from "@react-email/components";
import { createClient } from "@supabase/supabase-js";

import { TEMPLATES } from "@/lib/email-templates/registry";
import { adminNotificationFrom } from "@/lib/admin-notification-rules";
import { workshopReminderSender } from "./mail-sender-person.server";

const SITE_NAME = "Byggliggaren";
const SENDER_DOMAIN = "notify.byggliggaren.com";
const FROM_DOMAIN = "byggliggaren.com";

function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface QueueEmailInput {
  templateName: string;
  to: string;
  idempotencyKey: string;
  templateData?: Record<string, unknown>;
}

/**
 * Server-side (service role) enqueue of a registered transactional template.
 * Fire-and-forget: never throws, so callers (webhooks) don't fail on email issues.
 */
export async function queueTemplateEmail(input: QueueEmailInput): Promise<void> {
  try {
    const template = TEMPLATES[input.templateName];
    if (!template) {
      console.error("queueTemplateEmail: unknown template", input.templateName);
      return;
    }
    const recipientEmail = (template.to || input.to || "").trim();
    if (!recipientEmail) return;

    const supabase = createClient(
      process.env["SUPABASE_URL"]!,
      process.env["SUPABASE_SERVICE_ROLE_KEY"]!,
    );

    // Never send to suppressed addresses.
    const { data: suppressed } = await supabase
      .from("suppressed_emails")
      .select("id")
      .eq("email", recipientEmail.toLowerCase())
      .maybeSingle();
    if (suppressed) return;

    const reminderPerson = input.templateName === "bilverkstad-reminder"
      ? await workshopReminderSender(supabase, recipientEmail) : null;
    const data = { ...input.templateData, ...(reminderPerson ? { senderPerson: reminderPerson } : {}) };
    const element = React.createElement(template.component as any, data);
    const html = await render(element);
    const text = await render(element, { plainText: true });
    const subject =
      typeof template.subject === "function" ? template.subject(data as any) : template.subject;
    const messageId = crypto.randomUUID();

    const normalizedEmail = recipientEmail.toLowerCase();
    const { data: existingToken } = await supabase
      .from("email_unsubscribe_tokens")
      .select("token")
      .eq("email", normalizedEmail)
      .maybeSingle();

    let unsubscribeToken = existingToken?.token as string | undefined;
    if (!unsubscribeToken) {
      unsubscribeToken = generateToken();
      await supabase
        .from("email_unsubscribe_tokens")
        .upsert(
          { token: unsubscribeToken, email: normalizedEmail },
          { onConflict: "email", ignoreDuplicates: true },
        );
      const { data: storedToken } = await supabase
        .from("email_unsubscribe_tokens")
        .select("token")
        .eq("email", normalizedEmail)
        .maybeSingle();
      unsubscribeToken = (storedToken?.token as string | undefined) || unsubscribeToken;
    }

    await supabase.from("email_send_log").insert({
      message_id: messageId,
      template_name: input.templateName,
      recipient_email: recipientEmail,
      status: "pending",
    });

    const { error } = await supabase.rpc("enqueue_email", {
      queue_name: "transactional_emails",
      payload: {
        message_id: messageId,
        to: recipientEmail,
        from: reminderPerson ? `${reminderPerson} – Byggliggaren <info@byggliggaren.com>` : input.templateName === "admin-notification" ? adminNotificationFrom((data as { siteBrand?: string }).siteBrand) : template.from || `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
        sender_domain: SENDER_DOMAIN,
        subject,
        html,
        text,
        purpose: "transactional",
        label: input.templateName,
        idempotency_key: input.idempotencyKey,
        unsubscribe_token: unsubscribeToken,
        queued_at: new Date().toISOString(),
      },
    });
    if (error) console.error("queueTemplateEmail: enqueue failed", error);
  } catch (err) {
    console.error("queueTemplateEmail failed", err);
  }
}
