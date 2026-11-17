import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PM_SCB_CODES, type PmScbCode } from "@/lib/pm-leads";

async function assertAdmin(context: any) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!isAdmin) throw new Error("Forbidden");
}

export const importPmRegister = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { codes: string[] }) => {
    const codes = (Array.isArray(input?.codes) ? input.codes : []).filter((c): c is PmScbCode => c in PM_SCB_CODES);
    if (!codes.length) throw new Error("Välj minst en bransch");
    return { codes };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { importAllPmFromScb } = await import("@/lib/pm-leads.server");
    return importAllPmFromScb(data.codes);
  });

export const enrichPmLeads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { enrichPmBatch } = await import("@/lib/pm-leads.server");
    return enrichPmBatch();
  });
