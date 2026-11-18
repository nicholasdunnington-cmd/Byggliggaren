import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { TRADE_SCB_CODES, type TradeScbCode } from "@/lib/trade-leads";

async function assertAdmin(context: any) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!isAdmin) throw new Error("Forbidden");
}

export const importTradeRegister = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { codes: string[] }) => {
    const codes = (Array.isArray(input?.codes) ? input.codes : []).filter((c): c is TradeScbCode => c in TRADE_SCB_CODES);
    if (!codes.length) throw new Error("Välj minst en bransch");
    return { codes };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { importTradeFromScb } = await import("@/lib/trade-leads.server");
    return importTradeFromScb(data.codes);
  });

export const enrichTradeLeads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { enrichTradeBatch } = await import("@/lib/trade-leads.server");
    return enrichTradeBatch();
  });
