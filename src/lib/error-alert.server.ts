import { ADMIN_NOTIFICATION_EMAIL } from "./admin-notification-rules";
import {
  ERROR_LOG_URL,
  alertFingerprint,
  classifyCriticalError,
  fixPrompt,
  isCrashSource,
  stockholmDay,
  stockholmTime,
  type AlertInput,
} from "./error-alert-policy";
import { queueTemplateEmail } from "./queue-email.server";

/**
 * Emails the owner when a just-logged error is critical, at most once per
 * error type and day. Never throws: logging must not fail because of alerting.
 */
export async function alertIfCritical(row: AlertInput & { id?: string | null }): Promise<void> {
  try {
    // Cheap pure check first so ordinary noise costs no database work.
    let alert = classifyCriticalError(row);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (!alert && isCrashSource(row.source)) {
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { data: recent } = await supabaseAdmin
        .from("error_logs")
        .select("user_id,user_agent")
        .eq("message", row.message)
        .gte("ts", since)
        .limit(200);
      const visitors = new Set((recent ?? []).map((r) => r.user_id ?? r.user_agent ?? "unknown"));
      alert = classifyCriticalError(row, { distinctVisitors: visitors.size });
    }
    if (!alert) return;

    const now = new Date();
    const fingerprint = alertFingerprint(alert, row);
    const day = stockholmDay(now);
    // The primary key makes this the atomic once-per-type-per-day gate.
    const { error } = await supabaseAdmin.from("error_alerts").insert({
      fingerprint,
      day,
      title: alert.title,
      error_log_id: row.id ?? null,
    });
    if (error) {
      if (error.code !== "23505") console.error("error alert could not be recorded", error.message);
      return;
    }

    await queueTemplateEmail({
      templateName: "error-alert",
      to: ADMIN_NOTIFICATION_EMAIL,
      idempotencyKey: `error-alert-${day}-${fingerprint}`.slice(0, 200),
      templateData: {
        title: alert.title,
        why: alert.why,
        how: alert.how,
        message: row.message.slice(0, 600),
        detail: row.reason ? row.reason.slice(0, 300) : undefined,
        path: row.path ?? undefined,
        userEmail: row.user_email ?? undefined,
        occurredAt: stockholmTime(now),
        fixPrompt: fixPrompt(row),
        logUrl: ERROR_LOG_URL,
      },
    });
  } catch (err) {
    console.error("alertIfCritical failed", err);
  }
}
