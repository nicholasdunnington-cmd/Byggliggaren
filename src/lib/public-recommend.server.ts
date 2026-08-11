import * as React from "react";
import { render } from "@react-email/components";
import { createClient } from "@supabase/supabase-js";

const SITE_NAME = "Byggliggaren";
const SENDER_DOMAIN = "notify.byggliggaren.com";
const FROM_DOMAIN = "byggliggaren.com";
const SITE_URL = "https://byggliggaren.com";

function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface PublicRecommendInput {
  recipientEmail: string;
  senderName: string;
}

/** Creates a recommendation row (anonymous sender) and queues the email. */
export async function createAndSendPublicRecommendation(
  input: PublicRecommendInput,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient(
    process.env["SUPABASE_URL"]!,
    process.env["SUPABASE_SERVICE_ROLE_KEY"]!,
  );

  const recipientEmail = input.recipientEmail.trim().toLowerCase();
  const senderName = input.senderName.trim().slice(0, 80);

  // Simple abuse guard: max 5 recommendations per recipient per day.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("recommendations")
    .select("id", { count: "exact", head: true })
    .eq("recipient_email", recipientEmail)
    .gte("created_at", since);
  if ((count ?? 0) >= 5) {
    return { ok: false, error: "För många rekommendationer till denna adress just nu." };
  }

  const { data: row, error: insertError } = await supabase
    .from("recommendations")
    .insert({
      sender_user_id: null,
      sender_email: null,
      sender_name: senderName,
      recipient_email: recipientEmail,
    })
    .select("id, token")
    .single();
  if (insertError || !row) {
    console.error("public recommendation insert failed", insertError);
    return { ok: false, error: "Kunde inte skicka rekommendationen." };
  }

  // Respect suppression list.
  const { data: suppressed } = await supabase
    .from("suppressed_emails")
    .select("email")
    .eq("email", recipientEmail)
    .maybeSingle();
  if (suppressed) return { ok: true };

  const { template } = await import("@/lib/email-templates/recommendation");
  const data = {
    senderName,
    ctaUrl: `${SITE_URL}/api/public/r/${row.token}`,
  };
  const element = React.createElement(template.component as any, data);
  const html = await render(element);
  const text = await render(element, { plainText: true });
  const messageId = crypto.randomUUID();
  const subject =
    typeof template.subject === "function" ? template.subject(data) : template.subject;

  const { data: existingToken } = await supabase
    .from("email_unsubscribe_tokens")
    .select("token")
    .eq("email", recipientEmail)
    .maybeSingle();
  let unsubscribeToken = existingToken?.token as string | undefined;
  if (!unsubscribeToken) {
    unsubscribeToken = generateToken();
    await supabase
      .from("email_unsubscribe_tokens")
      .upsert(
        { token: unsubscribeToken, email: recipientEmail },
        { onConflict: "email", ignoreDuplicates: true },
      );
    const { data: storedToken } = await supabase
      .from("email_unsubscribe_tokens")
      .select("token")
      .eq("email", recipientEmail)
      .maybeSingle();
    unsubscribeToken = storedToken?.token || unsubscribeToken;
  }

  await supabase.from("email_send_log").insert({
    message_id: messageId,
    template_name: "recommendation",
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
      label: "recommendation",
      idempotency_key: `recommendation-${row.id}`,
      unsubscribe_token: unsubscribeToken,
      queued_at: new Date().toISOString(),
    },
  });
  if (error) {
    console.error("Failed to enqueue recommendation", error);
    return { ok: false, error: "Kunde inte skicka rekommendationen." };
  }
  return { ok: true };
}
