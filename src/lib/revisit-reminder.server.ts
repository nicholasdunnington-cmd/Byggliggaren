import * as React from "react";
import { render } from "@react-email/components";
import { createClient } from "@supabase/supabase-js";

import { TEMPLATES } from "@/lib/email-templates/registry";

const SITE_NAME = "Byggliggaren";
const SENDER_DOMAIN = "notify.byggliggaren.com";
const FROM_DOMAIN = "byggliggaren.com";

/** Loggnamn för återbesöks-påminnelsen (samma mall som 24h-påminnelsen). */
export const REVISIT_TEMPLATE_LOG_NAME = "activation-reminder-revisit";
const TEMPLATE_NAME = "activation-reminder";

/** Minsta tid sedan registrering innan påminnelsen får skickas. */
const MIN_ACCOUNT_AGE_HOURS = 24;
/** Minsta tid mellan två återbesöks-påminnelser till samma person. */
const MIN_INTERVAL_DAYS = 14;
/** Max antal återbesöks-påminnelser per person. */
const MAX_REMINDERS = 3;

function admin() {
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
  sb: ReturnType<typeof admin>,
  email: string,
): Promise<string | null> {
  const { data: existing } = await (sb.from("email_unsubscribe_tokens") as any)
    .select("token, used_at")
    .eq("email", email)
    .maybeSingle();
  if (existing && !existing.used_at) return existing.token as string;
  if (existing && existing.used_at) return null;
  const token = generateToken();
  await (sb.from("email_unsubscribe_tokens") as any).upsert(
    { token, email },
    { onConflict: "email", ignoreDuplicates: true },
  );
  const { data: stored } = await (sb.from("email_unsubscribe_tokens") as any)
    .select("token")
    .eq("email", email)
    .maybeSingle();
  return (stored?.token as string | undefined) ?? null;
}

export interface RevisitResult {
  status:
    | "queued"
    | "no_user"
    | "too_new"
    | "already_active"
    | "suppressed"
    | "too_soon"
    | "max_reached"
    | "enqueue_failed";
}

/**
 * Skickar aktiveringspåminnelsen igen när en registrerad person som aldrig
 * aktiverat ett projekt återvänder till sajten. `force` hoppar över
 * tidsintervallet (används för manuellt utskick från admin).
 */
export async function sendRevisitReminder(
  opts: { userId?: string; email?: string; force?: boolean },
): Promise<RevisitResult> {
  const sb = admin();

  // Hitta användaren
  let user: { id: string; email: string; created_at: string } | null = null;
  if (opts.userId) {
    const { data } = await (sb.auth.admin as any).getUserById(opts.userId);
    const u = data?.user;
    if (u?.email) user = { id: u.id, email: u.email, created_at: u.created_at };
  } else if (opts.email) {
    const wanted = opts.email.trim().toLowerCase();
    const { data } = await (sb.auth.admin as any).listUsers({ page: 1, perPage: 1000 });
    const u = ((data?.users ?? []) as Array<any>).find(
      (x) => (x.email ?? "").toLowerCase() === wanted,
    );
    if (u?.email) user = { id: u.id, email: u.email, created_at: u.created_at };
  }
  if (!user) return { status: "no_user" };

  const recipient = user.email.toLowerCase();

  if (
    !opts.force &&
    Date.now() - new Date(user.created_at).getTime() < MIN_ACCOUNT_AGE_HOURS * 3600_000
  ) {
    return { status: "too_new" };
  }

  // Har personen redan ett aktiverat/betalt projekt?
  const { data: activeProjects } = await (sb.from("projects") as any)
    .select("id")
    .eq("owner_id", user.id)
    .or("active.eq.true,stripe_subscription_id.not.is.null")
    .limit(1);
  if (activeProjects && activeProjects.length > 0) return { status: "already_active" };

  const { data: suppressed } = await (sb.from("suppressed_emails") as any)
    .select("id")
    .eq("email", recipient)
    .maybeSingle();
  if (suppressed) return { status: "suppressed" };

  // Frekvensspärr
  const { data: previous } = await (sb.from("email_send_log") as any)
    .select("created_at")
    .eq("recipient_email", recipient)
    .eq("template_name", REVISIT_TEMPLATE_LOG_NAME)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(MAX_REMINDERS);
  const prev = (previous ?? []) as Array<{ created_at: string }>;
  if (!opts.force) {
    if (prev.length >= MAX_REMINDERS) return { status: "max_reached" };
    if (
      prev[0] &&
      Date.now() - new Date(prev[0].created_at).getTime() < MIN_INTERVAL_DAYS * 86_400_000
    ) {
      return { status: "too_soon" };
    }
  }

  const unsubscribeToken = await ensureUnsubscribeToken(sb, recipient);
  if (!unsubscribeToken) return { status: "suppressed" };

  const { data: profile } = await (sb.from("profiles") as any)
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();
  const firstName = (profile?.full_name as string | null)?.split(" ")[0] || undefined;

  const template = TEMPLATES[TEMPLATE_NAME]!;
  const templateData = { firstName, ctaUrl: "https://byggliggaren.com/projects" };
  const element = React.createElement(template.component as any, templateData);
  const html = await render(element);
  const text = await render(element, { plainText: true });
  const subject =
    typeof template.subject === "function" ? template.subject(templateData) : template.subject;

  const messageId = `activation-revisit-${user.id}-${Date.now()}`;

  await (sb.from("email_send_log") as any).insert({
    message_id: messageId,
    template_name: REVISIT_TEMPLATE_LOG_NAME,
    recipient_email: recipient,
    status: "pending",
  });

  const { error } = await (sb.rpc as any)("enqueue_email", {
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
      label: REVISIT_TEMPLATE_LOG_NAME,
      idempotency_key: messageId,
      unsubscribe_token: unsubscribeToken,
      queued_at: new Date().toISOString(),
    },
  });

  if (error) {
    console.error("revisit reminder enqueue failed", error);
    await (sb.from("email_send_log") as any).insert({
      message_id: messageId,
      template_name: REVISIT_TEMPLATE_LOG_NAME,
      recipient_email: recipient,
      status: "failed",
      error_message: "Failed to enqueue",
    });
    return { status: "enqueue_failed" };
  }

  return { status: "queued" };
}
