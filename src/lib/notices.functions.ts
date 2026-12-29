import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { NOTICE_CATALOG, normalizeNoticeSettings, noticeDevice, noticeForSite, noticeOnForSite, type ManagedNoticeId, type NoticeSettings } from "./notice-settings";
import { buildNoticeHistory, decideNotice, EMPTY_HISTORY, type NoticeDecision, type NoticePlan } from "./notice-rules";

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}

/** Publika av/på-inställningar (innehåller inget känsligt). */
export const getPublicNoticeSettings = createServerFn({ method: "GET" })
  .inputValidator((d: { site?: string } | undefined) => ({ site: typeof d?.site === "string" ? d.site : null }))
  .handler(async ({ data }) => {
    const { loadNoticeSettings, resolveNoticeSite } = await import("./notice-settings.server");
    const s = await loadNoticeSettings();
    const site = resolveNoticeSite(data.site);
    const installCfg = noticeForSite(s, "install_app", site);
    const install = decideNotice({ afterCta: "later" }, installCfg, site, EMPTY_HISTORY, new Date());
    return {
      // Butikstipset visas före inloggning i den sparade webbappen, därför räknas det ut här.
      store_notice: decideNotice({ afterCta: "done" }, noticeForSite(s, "store_notice", site), site, EMPTY_HISTORY, new Date(), "web").show,
      price_hike: s.price_hike.enabled,
      coupon: noticeOnForSite(s.coupon, site),
      install_app: { show: install.show, later_days: installCfg.later_days },
    };
  });

/**
 * Vilka popuper den inloggade personen får se just nu på den här sajten: admininställningar
 * (sajt, period, max antal) plus personens egna svar ("Påminn mig senare", "Ej intresserad").
 */
export const getMyNoticePlan = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { site?: string; platform?: string } | undefined) => ({ site: typeof d?.site === "string" ? d.site : null, device: noticeDevice(d?.platform) }))
  .handler(async ({ data, context }): Promise<NoticePlan> => {
    const { loadNoticeSettings, resolveNoticeSite } = await import("./notice-settings.server");
    const site = resolveNoticeSite(data.site);
    const settings = await loadNoticeSettings();
    const { data: events } = await (context.supabase as any)
      .from("notice_events")
      .select("notice_id,event,ts")
      .eq("user_id", context.userId)
      .order("ts", { ascending: false })
      .limit(2000);
    const history = buildNoticeHistory((events ?? []) as { notice_id: string; event: string; ts: string }[]);
    const now = new Date();
    const notices = {} as Record<ManagedNoticeId, NoticeDecision>;
    for (const meta of NOTICE_CATALOG) {
      notices[meta.id] = decideNotice(meta, noticeForSite(settings, meta.id, site), site, history.get(meta.id) ?? EMPTY_HISTORY, now, data.device);
    }
    let ueProjectId: string | null = null;
    if (notices.ue_check.show) {
      const { data: project } = await context.supabase
        .from("projects")
        .select("id")
        .eq("owner_id", context.userId)
        .eq("active", true)
        .eq("site_brand", "byggliggaren")
        .neq("industry", "fordonsservice")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      ueProjectId = project?.id ?? null;
      if (!ueProjectId) notices.ue_check = { show: false, reason: "Inget aktivt byggprojekt" };
    }
    return { site, notices, ueProjectId };
  });

export const getNoticeSettingsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { loadNoticeSettings } = await import("./notice-settings.server");
    return loadNoticeSettings();
  });

export const saveNoticeSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: NoticeSettings) => normalizeNoticeSettings(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any).from("admin_settings").upsert({
      key: "notice_settings",
      value: data,
      updated_at: new Date().toISOString(),
      updated_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const NOTICE_RE = /^[a-z_]{2,40}$/;
const EVENT_RE = /^(shown|cta|later|dismiss|optout)$/;
const UUID_RE = /^[0-9a-f-]{36}$/i;

export const logNoticeEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { noticeId: string; event: string; projectId?: string | null }) => {
    if (!NOTICE_RE.test(d.noticeId) || !EVENT_RE.test(d.event)) throw new Error("Ogiltig");
    const projectId = d.projectId && UUID_RE.test(d.projectId) ? d.projectId : null;
    return { noticeId: d.noticeId, event: d.event, projectId };
  })
  .handler(async ({ data, context }) => {
    await (context.supabase as any).from("notice_events").insert({
      notice_id: data.noticeId,
      event: data.event,
      project_id: data.projectId,
      user_id: context.userId,
    });
    return { ok: true };
  });

export const adminNoticeOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const since = new Date(Date.now() - 365 * 86_400_000).toISOString();
    const [{ data: events }, { data: projects }, { data: profiles }] = await Promise.all([
      admin
        .from("notice_events")
        .select("notice_id,event,user_id,project_id,ts")
        .gte("ts", since)
        .order("ts", { ascending: false })
        .limit(5000),
      admin
        .from("projects")
        .select("id,name,owner_id,active,site_brand,created_at,cancel_at_period_end,cancel_reason,cancel_reason_note,cancel_reason_at")
        .order("created_at", { ascending: false })
        .limit(2000),
      admin.from("profiles").select("id,email,full_name").limit(5000),
    ]);
    const prof = new Map<string, { email: string | null; full_name: string | null }>();
    for (const p of profiles ?? []) prof.set(p.id, p);

    const cancellations: { project_id: string; project_name: string; owner_email: string | null; reason: string; note: string | null; at: string | null }[] = ((projects ?? []) as any[])
      .filter((p: any) => p.cancel_reason)
      .map((p: any) => ({
        project_id: p.id,
        project_name: p.name,
        owner_email: prof.get(p.owner_id)?.email ?? null,
        reason: p.cancel_reason as string,
        note: p.cancel_reason_note as string | null,
        at: p.cancel_reason_at as string | null,
      }))
      .sort((a: any, b: any) => (b.at ?? "").localeCompare(a.at ?? ""));

    return {
      events: (events ?? []) as {
        notice_id: string;
        event: string;
        user_id: string;
        project_id: string | null;
        ts: string;
      }[],
      projects: ((projects ?? []) as any[]).map((p: any): { id: string; name: string; owner_id: string | null; owner_email: string | null; active: boolean; site: string } => ({
        site: (p.site_brand as string | null) ?? "byggliggaren",
        id: p.id as string,
        name: p.name as string,
        owner_id: p.owner_id as string | null,
        owner_email: p.owner_id ? (prof.get(p.owner_id)?.email ?? null) : null,
        active: !!p.active,
      })),
      cancellations,
    };
  });
