import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type PeriodInput = { projectId: string; from: string; to: string };

function validPeriod<T extends PeriodInput>(data: T): T {
  if (!UUID_RE.test(data.projectId)) throw new Error("Ogiltigt projekt");
  if (!DATE_RE.test(data.from) || !DATE_RE.test(data.to)) throw new Error("Ogiltig period");
  return data;
}

export const getSpirisStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getConnection } = await import("./spiris.server");
    const conn = await getConnection(context.userId);
    return { connected: !!conn, connectedAt: conn?.created_at ?? null };
  });

export const startSpirisConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string }) => {
    if (!UUID_RE.test(data.projectId)) throw new Error("Ogiltigt projekt");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { buildAuthorizeUrl } = await import("./spiris.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const state = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
    const { error } = await supabaseAdmin
      .from("spiris_oauth_states")
      .insert({ state, user_id: context.userId, project_id: data.projectId });
    if (error) throw new Error(error.message);
    return { url: buildAuthorizeUrl(state) };
  });

export const disconnectSpiris = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { disconnect } = await import("./spiris.server");
    await disconnect(context.userId);
    return { ok: true };
  });

export const getProjectHoursSpiris = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: PeriodInput) => validPeriod(d))
  .handler(async ({ data, context }) => {
    const { loadProjectHours } = await import("./fortnox-hours.server");
    return loadProjectHours(context.supabase, data.projectId, data.from, data.to);
  });

export const listSpirisCustomers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { spirisFetchAll } = await import("./spiris.server");
    const list = await spirisFetchAll<Record<string, unknown>>(context.userId, "/customers");
    return list.map((c) => ({
      id: String(c["Id"] ?? ""),
      name: String(c["Name"] ?? ""),
      customerNumber: String(c["CustomerNumber"] ?? ""),
      orgNr: (c["CorporateIdentityNumber"] as string | null) ?? null,
    }));
  });

export const listSpirisArticles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { spirisFetchAll } = await import("./spiris.server");
    const list = await spirisFetchAll<Record<string, unknown>>(context.userId, "/articles");
    return list
      .filter((a) => a["IsActive"] !== false)
      .map((a) => ({ id: String(a["Id"] ?? ""), name: String(a["Name"] ?? ""), number: String(a["Number"] ?? "") }));
  });

export const exportInvoicesToSpiris = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: PeriodInput & { mapping: Record<string, string>; hourlyRate: number; articleId?: string }) => {
      validPeriod(data);
      if (!data.mapping || typeof data.mapping !== "object") throw new Error("Saknar koppling av företag");
      if (typeof data.hourlyRate !== "number" || data.hourlyRate < 0) throw new Error("Ogiltigt timpris");
      if (data.articleId && !UUID_RE.test(data.articleId)) throw new Error("Ogiltig artikel");
      return data;
    },
  )
  .handler(async ({ data, context }) => {
    const { data: owns } = await context.supabase.from("projects").select("id").eq("id", data.projectId).maybeSingle();
    if (!owns) throw new Error("Projektet hittades inte");
    const { runInvoiceExport } = await import("./spiris-export.server");
    return runInvoiceExport(context.supabase, context.userId, data);
  });

export const listSpirisExports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string }) => {
    if (!UUID_RE.test(data.projectId)) throw new Error("Ogiltigt projekt");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("spiris_exports")
      .select("id, mode, period_start, period_end, rows_count, created_at")
      .eq("project_id", data.projectId)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });
