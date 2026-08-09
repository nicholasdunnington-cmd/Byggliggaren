import * as React from "react";
import { render } from "@react-email/components";
import { createClient } from "@supabase/supabase-js";

const SITE_NAME = "Byggliggaren";
const SENDER_DOMAIN = "notify.byggliggaren.com";
const FROM_DOMAIN = "byggliggaren.com";

export interface AdminNotifyInput {
  event: "signup" | "project_created" | "project_activated";
  userEmail?: string | null;
  userName?: string | null;
  projectName?: string | null;
  projectAddress?: string | null;
  projectCity?: string | null;
  amountLabel?: string | null;
  idempotencyKey: string;
}

/**
 * Fire-and-forget admin notification email (to Nicholas).
 * Never throws — callers must not fail their flow because of this.
 */
function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function sendAdminNotification(input: AdminNotifyInput): Promise<void> {
  try {
    const supabase = createClient(
      process.env["SUPABASE_URL"]!,
      process.env["SUPABASE_SERVICE_ROLE_KEY"]!,
    );
    const { template } = await import("@/lib/email-templates/admin-notification");
    const recipientEmail = template.to!;
    const data = {
      event: input.event,
      userEmail: input.userEmail ?? undefined,
      userName: input.userName ?? undefined,
      projectName: input.projectName ?? undefined,
      projectAddress: input.projectAddress ?? undefined,
      projectCity: input.projectCity ?? undefined,
      amountLabel: input.amountLabel ?? undefined,
      createdAt: new Date().toISOString(),
    };
    const element = React.createElement(template.component as any, data);
    const html = await render(element);
    const text = await render(element, { plainText: true });
    const messageId = crypto.randomUUID();
    const subject =
      typeof template.subject === "function" ? template.subject(data) : template.subject;

    // Get or create an unsubscribe token for the recipient (required by email API)
    const normalizedEmail = recipientEmail.toLowerCase();
    const { data: existingToken } = await supabase
      .from("email_unsubscribe_tokens")
      .select("token")
      .eq("email", normalizedEmail)
      .maybeSingle();

    let unsubscribeToken: string;
    if (existingToken?.token) {
      unsubscribeToken = existingToken.token;
    } else {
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
      unsubscribeToken = storedToken?.token || unsubscribeToken;
    }

    await supabase.from("email_send_log").insert({
      message_id: messageId,
      template_name: "admin-notification",
      recipient_email: recipientEmail,
      status: "pending",
    });

    const { error } = await supabase.rpc("enqueue_email", {
      queue_name: "transactional_emails",
      payload: {
        message_id: messageId,
        to: recipientEmail,
        from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
        sender_domain: SENDER_DOMAIN,
        subject,
        html,
        text,
        purpose: "transactional",
        label: "admin-notification",
        idempotency_key: input.idempotencyKey,
        unsubscribe_token: unsubscribeToken,
        queued_at: new Date().toISOString(),
      },
    });
    if (error) console.error("Failed to enqueue admin notification", error);
  } catch (err) {
    console.error("Admin notification failed", err);
  }
}
