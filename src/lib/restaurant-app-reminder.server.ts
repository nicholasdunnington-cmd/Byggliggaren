import { createClient } from "@supabase/supabase-js";

import { queueTemplateEmail } from "@/lib/queue-email.server";
import {
  APP_REMINDER_LOOKBACK_DAYS,
  RESTAURANT_APP_REMINDER_TEMPLATE,
  isDueForAppReminder,
  reminderFirstName,
  type AppReminderProject,
} from "@/lib/restaurant-app-reminder";

type Row = AppReminderProject & { id: string; name: string | null; owner_id: string | null };

/**
 * Köar appmejlet till ägare av Restaurangboken-verksamheter som skapades i går (svensk tid).
 * Körs i den befintliga dagliga påminnelsekörningen, så inget extra schemalagt jobb behövs.
 * Högst ett mejl per mottagare, oavsett antal verksamheter eller omkörningar.
 */
export async function sendRestaurantAppReminders(now: Date): Promise<{ checked: number; queued: number }> {
  const supabase = createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_SERVICE_ROLE_KEY"]!);
  const since = new Date(now.getTime() - APP_REMINDER_LOOKBACK_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("projects")
    .select("id, name, owner_id, site_brand, parent_project_id, active, created_at")
    .eq("site_brand", "personalloggen")
    .gte("created_at", since)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);

  const due = ((data ?? []) as Row[]).filter((p) => isDueForAppReminder(p, now));
  const handled = new Set<string>();
  let queued = 0;
  for (const project of due) {
    if (!project.owner_id) continue;
    const { data: profile } = await supabase
      .from("profiles")
      .select("email, full_name")
      .eq("id", project.owner_id)
      .maybeSingle();
    const recipient = (profile?.["email"] as string | null | undefined)?.trim().toLowerCase();
    if (!recipient || handled.has(recipient)) continue;
    handled.add(recipient);

    const { data: earlier } = await supabase
      .from("email_send_log")
      .select("status")
      .eq("template_name", RESTAURANT_APP_REMINDER_TEMPLATE)
      .eq("recipient_email", recipient)
      .neq("status", "failed")
      .limit(1);
    if (earlier && earlier.length > 0) continue;

    const firstName = reminderFirstName(profile?.["full_name"] as string | null | undefined);
    await queueTemplateEmail({
      templateName: RESTAURANT_APP_REMINDER_TEMPLATE,
      to: recipient,
      idempotencyKey: `${RESTAURANT_APP_REMINDER_TEMPLATE}-${project.id}`,
      templateData: { ...(firstName ? { firstName } : {}), ...(project.name ? { projectName: project.name } : {}) },
    });
    queued++;
  }
  return { checked: due.length, queued };
}
