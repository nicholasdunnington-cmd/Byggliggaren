import * as React from "react";
import { render } from "@react-email/components";
import { createClient } from "@supabase/supabase-js";

import { TEMPLATES } from "@/lib/email-templates/registry";

const SITE_NAME = "Byggliggaren";
const SENDER_DOMAIN = "notify.byggliggaren.com";
const FROM_DOMAIN = "byggliggaren.com";


function sb() {
  return createClient(
    process.env["SUPABASE_URL"]!,
    process.env["SUPABASE_SERVICE_ROLE_KEY"]!,
  );
}

function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function ensureUnsubscribeToken(
  client: any,
  email: string,
): Promise<string | null> {
  const { data: existing } = await (client.from("email_unsubscribe_tokens") as any)
    .select("token, used_at")
    .eq("email", email)
    .maybeSingle();
  if (existing && !existing.used_at) return existing.token;
  if (existing && existing.used_at) return null;
  const token = generateToken();
  await (client.from("email_unsubscribe_tokens") as any).upsert(
    { token, email },
    { onConflict: "email", ignoreDuplicates: true },
  );
  const { data: stored } = await (client.from("email_unsubscribe_tokens") as any)
    .select("token")
    .eq("email", email)
    .maybeSingle();
  return stored?.token ?? null;
}

/**
 * Skickar ett mejl till projektägaren när kortbetalningen nekats.
 * Idempotent per projekt + faktura + försök. Kastar aldrig.
 */
export async function sendPaymentFailedEmail(input: {
  projectId: string;
  projectName?: string | null;
  ownerId: string;
  invoiceId?: string | null;
  attempt: number;
  amountLabel?: string | null;
  /** "first" = dagen betalningen nekades, "final" = dag 5 (sista påminnelsen). */
  stage?: "first" | "final";
}): Promise<void> {
  try {
    const client = sb();
    const TEMPLATE_NAME = input.stage === "final" ? "payment-failed-final" : "payment-failed";
    const template = TEMPLATES[TEMPLATE_NAME];
    if (!template) return;

    const messageId = `${TEMPLATE_NAME}-${input.projectId}-${input.invoiceId ?? "na"}-${input.attempt}`;
    const { data: existingLog } = await (client.from("email_send_log") as any)
      .select("status")
      .eq("message_id", messageId)
      .maybeSingle();
    if (existingLog && existingLog.status !== "failed") return;

    const { data: profile } = await (client.from("profiles") as any)
      .select("email, full_name")
      .eq("id", input.ownerId)
      .maybeSingle();
    if (!profile?.email) return;
    const recipient = (profile.email as string).toLowerCase();

    const { data: suppressed } = await (client.from("suppressed_emails") as any)
      .select("id")
      .eq("email", recipient)
      .maybeSingle();
    if (suppressed) return;

    const unsubscribeToken = await ensureUnsubscribeToken(client, recipient);
    if (!unsubscribeToken) return;

    const data = {
      firstName: (profile.full_name as string | null)?.split(" ")[0] || undefined,
      projectName: input.projectName ?? undefined,
      amountLabel: input.amountLabel ?? undefined,
      updateUrl: `https://byggliggaren.com/projekt`,
    };
    const element = React.createElement(template.component as any, data);
    const html = await render(element);
    const text = await render(element, { plainText: true });
    const subject =
      typeof template.subject === "function" ? template.subject(data) : template.subject;

    await (client.from("email_send_log") as any).insert({
      message_id: messageId,
      template_name: TEMPLATE_NAME,
      recipient_email: recipient,
      status: "pending",
    });

    const { error } = await (client.rpc as any)("enqueue_email", {
      queue_name: "transactional_emails",
      payload: {
        message_id: messageId,
        to: recipient,
        from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
        sender_domain: SENDER_DOMAIN,
        subject,
        html,
        text,
        purpose: "transactional",
        label: TEMPLATE_NAME,
        idempotency_key: messageId,
        unsubscribe_token: unsubscribeToken,
        queued_at: new Date().toISOString(),
      },
    });
    if (error) console.error("Failed to enqueue payment-failed email", error);
  } catch (err) {
    console.error("payment-failed email failed", err);
  }
}
