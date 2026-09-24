import { supabase } from "@/integrations/supabase/client";

export interface SendTransactionalEmailInput {
  templateName: string;
  recipientEmail?: string;
  idempotencyKey?: string;
  templateData?: Record<string, unknown>;
  /** Optional delay in seconds before the email is sent (scheduling). */
  delaySeconds?: number;
}

/**
 * Client-side helper to POST to /lovable/email/transactional/send
 * with the current user's Supabase JWT.
 * Silently returns on failure — callers should not block UX on notifications.
 */
export async function sendTransactionalEmail(input: SendTransactionalEmailInput): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) return;
    await fetch("/lovable/email/transactional/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });
  } catch (err) {
    console.warn("sendTransactionalEmail failed", err);
  }
}
