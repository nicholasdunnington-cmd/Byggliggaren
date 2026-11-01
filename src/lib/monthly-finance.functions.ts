import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { monthlyFinance, type FinanceLine } from "./monthly-finance";

export const getMonthlyFinance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { year: number }) => {
    if (!Number.isInteger(data.year) || data.year < 2000 || data.year > 2100) throw new Error("Ogiltigt år");
    return data;
  })
  .handler(async ({ context, data }) => {
    const { data: role, error: roleError } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle();
    if (roleError || !role) throw new Error("Forbidden");
    const lines: FinanceLine[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data: page, error } = await context.supabase.from("bookkeeping_voucher_lines")
        .select("id,account_number,debit,credit,bookkeeping_accounts!inner(account_type),bookkeeping_vouchers!inner(voucher_date)")
        .gte("bookkeeping_vouchers.voucher_date", `${data.year}-01-01`)
        .lt("bookkeeping_vouchers.voucher_date", `${data.year + 1}-01-01`)
        .order("id").range(offset, offset + 499);
      if (error) throw new Error("Bokföringen kunde inte hämtas");
      for (const row of page ?? []) lines.push({ account_number: row.account_number, debit: row.debit, credit: row.credit, account_type: row.bookkeeping_accounts.account_type, voucher_date: row.bookkeeping_vouchers.voucher_date });
      if ((page?.length ?? 0) < 500) break;
    }
    return { months: monthlyFinance(data.year, lines) };
  });