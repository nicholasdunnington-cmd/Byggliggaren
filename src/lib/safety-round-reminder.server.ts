/** Påminnelse om skyddsrond till administratörer, BAS-U och skyddsombud. Körs av den befintliga kvartskontrollen. */
import { intervalLabel, reminderRecipients, safetyReminderDue, settingsFromRow, type ReminderAdmin, type ReminderPerson } from "./safety-round";
import { documentAccess } from "./document-retention";
import { queueTemplateEmail } from "./queue-email.server";

function stockholm(now: Date) {
  const p: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now)) {
    if (part.type !== "literal") p[part.type] = part.value;
  }
  const date = `${p["year"]}-${p["month"]}-${p["day"]}`;
  return { date, minutes: Number(p["hour"]) * 60 + Number(p["minute"]), weekday: (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7 };
}

export async function runSafetyRoundReminders(now = new Date(), origin = "https://byggliggaren.com") {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin;
  const local = stockholm(now);
  const result = { due: 0, emails: 0, notices: 0 };
  const { data: settingsRows, error } = await db.from("safety_round_settings").select("*").eq("reminder_enabled", true).eq("weekday", local.weekday).limit(1000);
  if (error) throw new Error(error.message);
  for (const row of settingsRows ?? []) {
    const settings = settingsFromRow(row);
    const { data: project } = await db.from("projects").select("id,name,owner_id,site_brand,industry,active,documents_addon_active,documents_retention_until,start_date,end_date").eq("id", row.project_id).maybeSingle();
    if (!project || project.site_brand !== "byggliggaren" || (project.industry ?? "bygg") !== "bygg") continue;
    const access = documentAccess(project);
    if (access.locked || !access.readable) continue;
    const [{ data: lastRun }, { data: lastRound }] = await Promise.all([
      db.from("safety_round_reminder_runs").select("run_date").eq("project_id", project.id).order("run_date", { ascending: false }).limit(1).maybeSingle(),
      db.from("safety_rounds").select("round_date").eq("project_id", project.id).eq("status", "signed").order("round_date", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (!safetyReminderDue({ settings, today: local.date, weekday: local.weekday, nowMinutes: local.minutes, lastReminder: lastRun?.run_date ?? null, lastSignedRound: lastRound?.round_date ?? null, start: project.start_date, end: project.end_date })) continue;
    // En rad per projekt och dag gör att påminnelsen bara går ut en gång, även om två körningar överlappar.
    const { data: claimed } = await db.from("safety_round_reminder_runs").upsert({ project_id: project.id, run_date: local.date }, { onConflict: "project_id,run_date", ignoreDuplicates: true }).select("project_id");
    if (!claimed?.length) continue;
    result.due++;

    const admins: ReminderAdmin[] = [];
    if (project.owner_id) {
      const { data: owner } = await db.from("profiles").select("email").eq("id", project.owner_id).maybeSingle();
      admins.push({ userId: project.owner_id, email: owner?.email ?? null });
    }
    const { data: members } = await db.from("project_members").select("user_id,invited_email,role,accepted_at").eq("project_id", project.id).not("accepted_at", "is", null);
    for (const m of members ?? []) if (m.user_id && m.role === "admin") admins.push({ userId: m.user_id, email: m.invited_email });
    const { data: people } = await db.from("employees").select("name,role,email,companies!inner(project_id)").eq("companies.project_id", project.id).limit(2000);
    const recipients = reminderRecipients(settings, admins, (people ?? []) as ReminderPerson[]);
    const { count: open } = await db.from("safety_round_deviations").select("id", { count: "exact", head: true }).eq("project_id", project.id).is("resolved_at", null);
    const url = `/projects/${project.id}/skyddsrond`;

    for (const to of recipients.emails) {
      await queueTemplateEmail({
        templateName: "safety-round-reminder", to, idempotencyKey: `skyddsrond-${project.id}-${local.date}-${to}`,
        templateData: { projectName: project.name, intervalLabel: intervalLabel(settings.intervalDays), openDeviations: open ?? 0, lastRound: lastRound?.round_date, ctaUrl: `${origin}${url}` },
      });
      result.emails++;
    }
    for (const user of recipients.users) {
      const { error: noteError } = await db.rpc("notify_user", { _user: user, _project: project.id, _kind: "skyddsrond", _title: "Dags för skyddsrond", _body: `${project.name}${open ? ` · ${open} öppna avvikelser` : ""}`, _url: url });
      if (!noteError) result.notices++;
    }
    await db.from("safety_round_reminder_runs").update({ emails: recipients.emails.length, notices: recipients.users.length }).eq("project_id", project.id).eq("run_date", local.date);
  }
  return result;
}
