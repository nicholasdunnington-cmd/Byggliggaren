import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ACCOUNTING_SCB_CODES as TRADE_SCB_CODES, type AccountingScbCode as TradeScbCode } from "@/lib/accounting-leads";

async function assertAdmin(context: any) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!isAdmin) throw new Error("Forbidden");
}

export const importAccountingRegister = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { codes: string[] }) => {
    const codes = (Array.isArray(input?.codes) ? input.codes : []).filter((c): c is TradeScbCode => c in TRADE_SCB_CODES);
    if (!codes.length) throw new Error("Välj minst en bransch");
    return { codes };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { importAccountingFromScb } = await import("@/lib/accounting-leads.server");
    return importAccountingFromScb(data.codes);
  });

export const enrichAccountingLeads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { enrichAccountingBatch } = await import("@/lib/accounting-leads.server");
    return enrichAccountingBatch();
  });

export const startAccountingGoogle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { lan?: string; sni?: string }) => ({
    lan: typeof input?.lan === "string" && /^\d{2}$/.test(input.lan) ? input.lan : undefined,
    sni: typeof input?.sni === "string" && input.sni in TRADE_SCB_CODES ? input.sni : undefined,
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { startAccountingGoogleLookup } = await import("@/lib/accounting-leads.server");
    return startAccountingGoogleLookup(data);
  });

export const checkAccountingGoogle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { importAccountingGoogleLookups } = await import("@/lib/accounting-leads.server");
    return importAccountingGoogleLookups();
  });
