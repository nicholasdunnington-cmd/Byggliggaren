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

export const getFortnoxStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getConnection } = await import("./fortnox.server");
    const conn = await getConnection(context.userId);
    return {
      connected: !!conn,
      scopes: conn?.scopes ?? "",
      connectedAt: conn?.created_at ?? null,
    };
  });

export const startFortnoxConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string }) => {
    if (!UUID_RE.test(data.projectId)) throw new Error("Ogiltigt projekt");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { buildAuthorizeUrl } = await import("./fortnox.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const state = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
    const { error } = await supabaseAdmin
      .from("fortnox_oauth_states")
      .insert({ state, user_id: context.userId, project_id: data.projectId });
    if (error) throw new Error(error.message);
    return { url: buildAuthorizeUrl(state) };
  });

export const disconnectFortnox = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { disconnect } = await import("./fortnox.server");
    await disconnect(context.userId);
    return { ok: true };
  });

export const getProjectHours = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validPeriod)
  .handler(async ({ data, context }) => {
    const { loadProjectHours } = await import("./fortnox-hours.server");
    return loadProjectHours(context.supabase, data.projectId, data.from, data.to);
  });

export const listFortnoxEmployees = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { fortnoxFetch } = await import("./fortnox.server");
    const res = await fortnoxFetch<{ Employees?: Array<Record<string, unknown>> }>(
      context.userId,
      "/3/employees?limit=500",
    );
    return (res.Employees ?? []).map((e) => ({
      id: String(e["EmployeeId"] ?? ""),
      name: String(e["FullName"] ?? e["FirstName"] ?? ""),
      personalNumber: (e["PersonalIdentityNumber"] as string | null) ?? null,
    }));
  });

export const listFortnoxCustomers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { fortnoxFetch } = await import("./fortnox.server");
    const res = await fortnoxFetch<{ Customers?: Array<Record<string, unknown>> }>(
      context.userId,
      "/3/customers?limit=500",
    );
    return (res.Customers ?? []).map((c) => ({
      customerNumber: String(c["CustomerNumber"] ?? ""),
      name: String(c["Name"] ?? ""),
      orgNr: (c["OrganisationNumber"] as string | null) ?? null,
    }));
  });

/** Send worked hours as time registrations (löneunderlag). */
export const exportTimeToFortnox = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: PeriodInput & { mapping: Record<string, string> }) => {
    validPeriod(data);
    if (!data.mapping || typeof data.mapping !== "object") throw new Error("Saknar koppling av personer");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { runTimeExport } = await import("./fortnox-export.server");
    return runTimeExport(context.supabase, context.userId, data);
  });

/** Send worked hours as invoice drafts per company (fakturaunderlag). */
export const exportInvoicesToFortnox = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: PeriodInput & { mapping: Record<string, string>; hourlyRate: number; articleNumber?: string }) => {
      validPeriod(data);
      if (!data.mapping || typeof data.mapping !== "object") throw new Error("Saknar koppling av företag");
      if (!Number.isFinite(data.hourlyRate) || data.hourlyRate < 0) throw new Error("Ogiltigt timpris");
      return data;
    },
  )
  .handler(async ({ data, context }) => {
    const { runInvoiceExport } = await import("./fortnox-export.server");
    return runInvoiceExport(context.supabase, context.userId, data);
  });

export const listFortnoxExports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string }) => {
    if (!UUID_RE.test(data.projectId)) throw new Error("Ogiltigt projekt");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("fortnox_exports")
      .select("id, mode, period_start, period_end, rows_count, result, created_at")
      .eq("project_id", data.projectId)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });
