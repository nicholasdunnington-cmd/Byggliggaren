import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PERMIT_LAN } from "@/lib/permit-leads";

async function assertAdmin(context: any) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!isAdmin) throw new Error("Forbidden");
}
const UUID = /^[0-9a-f-]{36}$/;

export const startPermitRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { lan: string; days: number; budgetUsd: number }) => {
    if (input.lan !== "alla" && !PERMIT_LAN.includes(input.lan)) throw new Error("Okänt län");
    if (![14, 30].includes(input.days)) throw new Error("Ogiltig period");
    const b = Number(input.budgetUsd);
    if (!Number.isFinite(b) || b < 0.5 || b > 5) throw new Error("Maxkostnaden måste vara 0,50–5 USD");
    return { lan: input.lan, days: input.days, budgetUsd: b };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { createRun } = await import("@/lib/permit-leads.server");
    return createRun({ ...data, userId: (context as any).userId });
  });

export const collectPermitKommun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { runId: string; code: string }) => {
    if (!UUID.test(input.runId) || !/^\d{4}$/.test(input.code)) throw new Error("Ogiltig förfrågan");
    return input;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { collectKommun } = await import("@/lib/permit-leads.server");
    return collectKommun(data.runId, data.code);
  });

export const advancePermitRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { runId: string }) => {
    if (!UUID.test(input.runId)) throw new Error("Ogiltig förfrågan");
    return input;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { advanceRun } = await import("@/lib/permit-leads.server");
    return advanceRun(data.runId);
  });

export const cancelPermitRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { runId: string }) => {
    if (!UUID.test(input.runId)) throw new Error("Ogiltig förfrågan");
    return input;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { failRun } = await import("@/lib/permit-leads.server");
    await failRun(data.runId, "Avbruten av admin");
    return { ok: true };
  });
