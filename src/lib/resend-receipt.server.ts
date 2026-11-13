import * as React from "react";
import { render } from "@react-email/components";
import { createClient } from "@supabase/supabase-js";

import { TEMPLATES } from "@/lib/email-templates/registry";

/**
 * Byggliggaren-only: receipts sent through Resend with the PDF attached as a
 * real file (accounting inboxes cannot follow download links). All other
 * emails keep using the existing queue. Returns false on any failure so the
 * caller can fall back to the link-based email.
 */
const GATEWAY_URL = "https://connector-gateway.lovable.dev/resend";
export const RECEIPT_FROM = "Byggliggaren <kvitto@faktura.byggliggaren.com>";
const REPLY_TO = "info@byggliggaren.com";

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export interface AttachedReceiptInput {
  templateName: "monthly-receipt" | "project-receipt";
  to: string;
  idempotencyKey: string;
  templateData: Record<string, unknown>;
  pdf: { bytes: Uint8Array; filename: string };
}

export async function sendReceiptWithAttachment(input: AttachedReceiptInput): Promise<boolean> {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  const to = input.to.trim();
  if (!lovableKey || !resendKey || !to) return false;

  const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  try {
    const { data: suppressed } = await supabase
      .from("suppressed_emails").select("id").eq("email", to.toLowerCase()).maybeSingle();
    if (suppressed) return true; // never send, and don't fall back either

    const template = TEMPLATES[input.templateName];
    if (!template) return false;
    const data = { ...input.templateData, attached: true };
    const element = React.createElement(template.component as any, data);
    const html = await render(element);
    const text = await render(element, { plainText: true });
    const subject = typeof template.subject === "function" ? template.subject(data as any) : template.subject;

    const res = await fetch(`${GATEWAY_URL}/emails`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": resendKey,
        "Idempotency-Key": input.idempotencyKey,
      },
      body: JSON.stringify({
        from: RECEIPT_FROM,
        to: [to],
        reply_to: REPLY_TO,
        subject,
        html,
        text,
        attachments: [{ filename: input.pdf.filename, content: bytesToBase64(input.pdf.bytes) }],
      }),
    });
    const body = await res.text();
    await supabase.from("email_send_log").insert({
      message_id: crypto.randomUUID(),
      template_name: input.templateName,
      recipient_email: to,
      status: res.ok ? "sent" : "failed",
      error_message: res.ok ? null : `Resend [${res.status}]: ${body.slice(0, 500)}`,
      metadata: { provider: "resend", attachment: input.pdf.filename, idempotency_key: input.idempotencyKey },
    });
    if (!res.ok) {
      console.error(`Resend receipt failed [${res.status}]: ${body}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Resend receipt failed", err);
    return false;
  }
}
