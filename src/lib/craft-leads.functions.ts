import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CRAFT_SCB_CODES, type CraftScbCode } from "@/lib/craft-leads";

async function assertAdmin(context: any) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!isAdmin) throw new Error("Forbidden");
}

export const importCraftRegister = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { codes: string[] }) => {
    const codes = (Array.isArray(input?.codes) ? input.codes : []).filter((c): c is CraftScbCode => c in CRAFT_SCB_CODES);
    if (!codes.length) throw new Error("Välj minst en bransch");
    return { codes };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { importCraftFromScb } = await import("@/lib/trade-leads.server");
    return importCraftFromScb(data.codes);
  });

export const enrichCraftLeads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { enrichCraftBatch } = await import("@/lib/trade-leads.server");
    return enrichCraftBatch();
  });
