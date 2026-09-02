import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type PeriodInput = { projectId: string; from: string; to: string };

function validPeriod(data: PeriodInput): PeriodInput {
  if (!UUID_RE.test(data.projectId)) throw new Error("Ogiltigt projekt");
  if (!DATE_RE.test(data.from) || !DATE_RE.test(data.to)) throw new Error("Ogiltig period");
  return data;
}

export const getBokioStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getConnection } = await import("./bokio.server");
    const conn = await getConnection(context.userId);
    return {
      connected: !!conn,
      scopes: conn?.scopes ?? "",
      connectedAt: conn?.created_at ?? null,
    };
  });

export const startBokioConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string }) => {
    if (!UUID_RE.test(data.projectId)) throw new Error("Ogiltigt projekt");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { buildAuthorizeUrl } = await import("./bokio.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const state = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
    const { error } = await supabaseAdmin
      .from("bokio_oauth_states")
      .insert({ state, user_id: context.userId, project_id: data.projectId });
    if (error) throw new Error(error.message);
    return { url: buildAuthorizeUrl(state) };
  });

export const disconnectBokio = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { disconnect } = await import("./bokio.server");
    await disconnect(context.userId);
    return { ok: true };
  });

export const getProjectHoursBokio = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validPeriod)
  .handler(async ({ data, context }) => {
    const { loadProjectHours } = await import("./fortnox-hours.server");
    return loadProjectHours(context.supabase, data.projectId, data.from, data.to);
  });

export const listBokioCustomers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { bokioFetchAll } = await import("./bokio.server");
    const list = await bokioFetchAll<Record<string, unknown>>(context.userId, "/customers?pageSize=100");
    return list.map((c) => ({
      id: String(c["id"] ?? c["Id"] ?? ""),
      name: String(c["name"] ?? c["Name"] ?? ""),
      orgNr: (c["organisationNumber"] as string | null) ?? (c["orgNumber"] as string | null) ?? null,
    }));
  });

/** Skicka arbetade timmar som journalverifikat (löne-/bokföringsunderlag). */
export const exportJournalToBokio = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: PeriodInput & { mapping: Record<string, string> }) => {
    validPeriod(data);
    if (!data.mapping || typeof data.mapping !== "object") throw new Error("Saknar koppling av företag");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { runJournalExport } = await import("./bokio-export.server");
    return runJournalExport(context.supabase, context.userId, data);
  });

/** Skicka arbetade timmar som fakturautkast per företag (fakturaunderlag). */
export const exportInvoicesToBokio = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: PeriodInput & { mapping: Record<string, string>; hourlyRate: number }) => {
    validPeriod(data);
    if (!data.mapping || typeof data.mapping !== "object") throw new Error("Saknar koppling av företag");
    if (!Number.isFinite(data.hourlyRate) || data.hourlyRate < 0) throw new Error("Ogiltigt timpris");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { runInvoiceExport } = await import("./bokio-export.server");
    return runInvoiceExport(context.supabase, context.userId, data);
  });

export const listBokioExports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string }) => {
    if (!UUID_RE.test(data.projectId)) throw new Error("Ogiltigt projekt");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("bokio_exports")
      .select("id, mode, period_start, period_end, rows_count, result, created_at")
      .eq("project_id", data.projectId)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });
