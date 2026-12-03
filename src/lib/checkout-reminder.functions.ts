import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isPushEndpoint, isReminderTime, reminderTimeFor } from "./checkout-reminder";
import { LANGUAGES } from "./checkin-i18n";

const token = z.string().regex(/^[A-Za-z0-9_-]{8,128}$/);
const key = z.string().regex(/^[A-Za-z0-9_-]{16,200}$/);
const langs = LANGUAGES.map((l) => l.code) as string[];

async function projectByToken(qrToken: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).from("projects")
    .select("id,active,site_brand,checkout_reminder_enabled,checkout_reminder_time").eq("qr_token", qrToken).maybeSingle();
  if (error || !data) throw new Error("Projekt hittades inte");
  return { db: supabaseAdmin as any, project: data as { id: string; active: boolean; site_brand: string; checkout_reminder_enabled: boolean; checkout_reminder_time: string | null } };
}

/** Om projektet har påminnelsen påslagen, vilken tid som gäller och den publika nyckel telefonen behöver. */
export const getCheckoutReminderInfo = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token }).parse(d))
  .handler(async ({ data }) => {
    const { project } = await projectByToken(data.token);
    if (!project.active || !project.checkout_reminder_enabled) return { enabled: false as const, time: "", publicKey: "" };
    const { getVapid } = await import("./web-push.server");
    return { enabled: true as const, time: reminderTimeFor(project), publicKey: (await getVapid()).publicKey };
  });

/** Sparar telefonens notisadress. Kräver att personen är incheckad på just den här enheten. */
export const saveCheckoutReminder = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({
    token, employeeId: z.string().uuid(), lang: z.string().max(5),
    endpoint: z.string().max(1000).refine(isPushEndpoint, "Ogiltig notisadress"), p256dh: key, auth: key,
  }).parse(d))
  .handler(async ({ data }) => {
    const { db, project } = await projectByToken(data.token);
    if (!project.active || !project.checkout_reminder_enabled) return { ok: false as const, reason: "disabled" as const };
    const { checkedInWorker } = await import("./worker-access.server");
    if (!await checkedInWorker(project.id, data.employeeId)) return { ok: false as const, reason: "not_checked_in" as const };
    const { error } = await db.from("push_subscriptions").upsert({
      endpoint: data.endpoint, p256dh: data.p256dh, auth: data.auth, project_id: project.id, employee_id: data.employeeId,
      lang: langs.includes(data.lang) ? data.lang : "sv", updated_at: new Date().toISOString(),
    }, { onConflict: "endpoint,project_id" });
    if (error) throw new Error("Påminnelsen kunde inte sparas");
    return { ok: true as const, time: reminderTimeFor(project) };
  });

/** Stänger av påminnelsen för telefonen. Notisadressen är hemlig för enheten och räcker som bevis. */
export const removeCheckoutReminder = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, endpoint: z.string().max(1000) }).parse(d))
  .handler(async ({ data }) => {
    const { db, project } = await projectByToken(data.token);
    await db.from("push_subscriptions").delete().eq("project_id", project.id).eq("endpoint", data.endpoint);
    return { ok: true };
  });

/** Projektets ägare och accepterade administratörer slår på eller av påminnelsen och väljer tid. */
export const updateCheckoutReminderSetting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ projectId: z.string().uuid(), enabled: z.boolean(), time: z.string().refine(isReminderTime, "Ogiltig tid") }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: allowed, error: permissionError } = await context.supabase.rpc("is_project_attendance_admin", { _user: context.userId, _project: data.projectId });
    if (permissionError || !allowed) throw new Error("Du har inte behörighet att ändra inställningen");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any).from("projects")
      .update({ checkout_reminder_enabled: data.enabled, checkout_reminder_time: data.time }).eq("id", data.projectId);
    if (error) throw new Error("Inställningen kunde inte sparas");
    return { ok: true };
  });
