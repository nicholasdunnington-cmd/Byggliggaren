/** Påminner den som står kvar som incheckad vid projektets valda tid. Körs av den befintliga kvartskontrollen för automatisk utcheckning. */
import { fill, reminderDue, reminderText, reminderTimeFor, stillCheckedIn, REMINDER_MAX_CHECKED_IN_MS, type CheckInRow } from "./checkout-reminder";
import { sendPush } from "./web-push.server";

const ICONS: Record<string, string> = { personalloggen: "/personalloggen-icon-192.png", pizza: "/pizza-icon-192.png" };

function stockholm(now: Date) {
  const p: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now)) {
    if (part.type !== "literal") p[part.type] = part.value;
  }
  const date = `${p["year"]}-${p["month"]}-${p["day"]}`;
  return { date, minutes: Number(p["hour"]) * 60 + Number(p["minute"]), weekday: (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7 };
}

export async function runCheckoutReminders(now = new Date()) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const local = stockholm(now);
  const result = { projects: 0, stillIn: 0, pushes: 0, removed: 0 };

  const projects: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("projects").select("id,name,qr_token,site_brand,checkout_reminder_time")
      .eq("active", true).eq("checkout_reminder_enabled", true).order("id").range(from, from + 999);
    if (error) throw new Error(error.message);
    projects.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }

  for (const project of projects) {
    const time = reminderTimeFor(project);
    if (!reminderDue(time, local.minutes)) continue;
    // En rad per projekt och dag gör att påminnelsen bara går ut en gång, även om två körningar överlappar.
    const { data: claimed, error: claimError } = await db.from("checkout_reminder_runs")
      .upsert({ project_id: project.id, run_date: local.date }, { onConflict: "project_id,run_date", ignoreDuplicates: true }).select("project_id");
    if (claimError || !claimed?.length) continue;
    result.projects++;

    const { data: rows, error } = await db.from("check_ins").select("id,employee_id,type,ts").eq("project_id", project.id)
      .gte("ts", new Date(now.getTime() - REMINDER_MAX_CHECKED_IN_MS).toISOString()).order("ts", { ascending: false }).limit(5000);
    if (error) { console.error("checkout reminder: check-ins", project.id, error.message); continue; }
    const open = stillCheckedIn((rows ?? []) as CheckInRow[], now);
    if (!open.length) continue;
    result.stillIn += open.length;

    let pushes = 0;
    const latestByEmployee = new Map(open.map((r) => [r.employee_id, r.id]));
    const { data: subs } = await db.from("push_subscriptions").select("id,endpoint,p256dh,auth,employee_id,lang,reminded_check_in_id")
      .eq("project_id", project.id).in("employee_id", [...latestByEmployee.keys()]);
    for (const sub of subs ?? []) {
      const checkInId = latestByEmployee.get(sub.employee_id);
      if (!checkInId || sub.reminded_check_in_id === checkInId) continue;
      const text = reminderText(sub.lang);
      const sent = await sendPush(sub, {
        title: text.title, body: fill(text.body, { project: project.name }), url: `/checkin/${project.qr_token}`,
        icon: ICONS[project.site_brand] ?? "/icon-192.png", tag: `utcheckning-${project.id}`,
      });
      if (sent.gone) { await db.from("push_subscriptions").delete().eq("id", sub.id); result.removed++; continue; }
      if (sent.ok) { await db.from("push_subscriptions").update({ reminded_check_in_id: checkInId }).eq("id", sub.id); pushes++; }
    }
    result.pushes += pushes;
    await db.from("checkout_reminder_runs").update({ still_in: open.length, pushes_sent: pushes }).eq("project_id", project.id).eq("run_date", local.date);

    // Väntar en automatisk utcheckning senare i dag rättas tiderna av sig själva: då behövs ingen notis till ledningen.
    const { data: auto } = await db.from("project_auto_checkout").select("time_local").eq("project_id", project.id).eq("weekday", local.weekday).eq("enabled", true).maybeSingle();
    const autoLater = auto?.time_local && Number(auto.time_local.slice(0, 2)) * 60 + Number(auto.time_local.slice(3, 5)) > local.minutes;
    if (!autoLater) {
      const { error: noteError } = await db.rpc("notify_project_admins", {
        _project: project.id, _kind: "kvar_incheckade",
        _title: open.length === 1 ? "1 person är fortfarande incheckad" : `${open.length} personer är fortfarande incheckade`,
        _body: `${project.name} kl. ${time}. Rätta tiden om någon har glömt att checka ut.`,
        _url: `/projects/${project.id}/live`,
      });
      if (noteError) console.error("checkout reminder: notice", project.id, noteError.message);
    }
  }
  return result;
}
