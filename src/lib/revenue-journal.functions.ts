import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { StripeEnv } from "@/lib/stripe.server";
import {
  ACCOUNTS_KEY,
  DEFAULT_ACCOUNTS,
  assertAdmin,
  buildJournal,
  monthBounds,
  monthLabelSv,
  normalizeMonth,
  splitVat,
  type RevenueJournalAccounts,
} from "@/lib/revenue-journal.server";

export const listRevenueJournals = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: receipts }, { data: journals }] = await Promise.all([
      (supabaseAdmin as any)
        .from("receipts")
        .select("id, amount, created_at")
        .gt("amount", 0)
        .order("created_at", { ascending: true }),
      (supabaseAdmin as any)
        .from("revenue_journals")
        .select("id, period_month, status, gross_amount, vat_amount, net_amount, stripe_fees, invoice_count, voucher_number, posted_at"),
    ]);

    const perMonth = new Map<string, { gross: number; count: number }>();
    for (const r of (receipts ?? []) as any[]) {
      const key = String(r.created_at).slice(0, 7);
      const cur = perMonth.get(key) ?? { gross: 0, count: 0 };
      cur.gross += Number(r.amount) || 0;
      cur.count += 1;
      perMonth.set(key, cur);
    }

    const nowMonth = new Date().toISOString().slice(0, 7);
    if (!perMonth.has(nowMonth)) perMonth.set(nowMonth, { gross: 0, count: 0 });

    const journalByMonth = new Map<string, any>();
    for (const j of (journals ?? []) as any[]) {
      journalByMonth.set(String(j.period_month).slice(0, 7), j);
    }
    for (const key of journalByMonth.keys()) {
      if (!perMonth.has(key)) perMonth.set(key, { gross: 0, count: 0 });
    }

    const months = [...perMonth.keys()].sort().reverse();
    return months.map((month) => {
      const agg = perMonth.get(month)!;
      const journal = journalByMonth.get(month);
      const { ended } = monthBounds(month);
      const status: "posted" | "ready" | "ongoing" = journal?.status === "posted"
        ? "posted"
        : ended ? "ready" : "ongoing";
      const split = splitVat(agg.gross);
      return {
        month,
        label: `Intäktsjournal – ${monthLabelSv(month)}`,
        status,
        invoiceCount: journal?.status === "posted" ? journal.invoice_count : agg.count,
        gross: (journal?.status === "posted" ? journal.gross_amount : agg.gross) / 100,
        vat: (journal?.status === "posted" ? journal.vat_amount : split.vat) / 100,
        net: (journal?.status === "posted" ? journal.net_amount : split.net) / 100,
        stripeFees: journal?.status === "posted" ? journal.stripe_fees / 100 : null,
        voucherNumber: journal?.voucher_number ?? null,
        postedAt: journal?.posted_at ?? null,
      };
    });
  });

export const getRevenueJournal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { month: string; environment: StripeEnv }) => ({
    month: normalizeMonth(d.month),
    environment: d.environment === "sandbox" ? ("sandbox" as const) : ("live" as const),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const built = await buildJournal(data.month, data.environment);
    const { rawTransactions: _tx, ore: _ore, ...rest } = built;
    return rest;
  });

export const postRevenueJournal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { month: string; environment: StripeEnv }) => ({
    month: normalizeMonth(d.month),
    environment: d.environment === "sandbox" ? ("sandbox" as const) : ("live" as const),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const built = await buildJournal(data.month, data.environment);

    if (built.posted) throw new Error("Intäktsjournalen är redan bokförd.");
    if (!built.canPost) {
      throw new Error(built.issues[0] ?? "Journalen kan inte bokföras.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bounds = monthBounds(data.month);

    const { data: latest } = await (supabaseAdmin as any)
      .from("bookkeeping_vouchers")
      .select("voucher_number")
      .order("voucher_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextNumber = Number(latest?.voucher_number ?? 0) + 1;

    const { data: voucher, error: voucherError } = await (supabaseAdmin as any)
      .from("bookkeeping_vouchers")
      .insert({
        voucher_number: nextNumber,
        voucher_date: bounds.lastDate,
        description: built.label,
        created_by: context.userId,
      })
      .select("id, voucher_number")
      .single();
    if (voucherError) throw new Error(voucherError.message);

    const { error: linesError } = await (supabaseAdmin as any)
      .from("bookkeeping_voucher_lines")
      .insert(
        built.entryLines.map((l) => ({
          voucher_id: voucher.id,
          account_number: l.account,
          debit: l.debit,
          credit: l.credit,
        })),
      );
    if (linesError) {
      await (supabaseAdmin as any).from("bookkeeping_vouchers").delete().eq("id", voucher.id);
      throw new Error(linesError.message);
    }

    const journalPayload = {
      period_month: bounds.firstDate,
      status: "posted",
      gross_amount: built.ore.grossOre,
      vat_amount: built.ore.vatOre,
      net_amount: built.ore.netOre,
      stripe_fees: built.ore.feesOre,
      stripe_net: built.ore.stripeNetOre,
      invoice_count: built.invoices.length,
      currency: "sek",
      stripe_evidence: { transactions: built.rawTransactions, fetched_at: new Date().toISOString() },
      accounts: built.accounts,
      voucher_id: voucher.id,
      voucher_number: voucher.voucher_number,
      posted_at: new Date().toISOString(),
      posted_by: context.userId,
    };

    const { data: journal, error: journalError } = await (supabaseAdmin as any)
      .from("revenue_journals")
      .upsert(journalPayload, { onConflict: "period_month" })
      .select("id")
      .single();
    if (journalError) {
      await (supabaseAdmin as any).from("bookkeeping_vouchers").delete().eq("id", voucher.id);
      throw new Error(journalError.message);
    }

    const { error: invoiceError } = await (supabaseAdmin as any)
      .from("revenue_journal_invoices")
      .insert(
        built.invoices.map((i) => ({
          journal_id: journal.id,
          receipt_id: i.receiptId,
          receipt_number: i.receiptNumber,
          gross_amount: Math.round(i.gross * 100),
          vat_amount: Math.round(i.vat * 100),
          net_amount: Math.round(i.net * 100),
          paid_at: i.paidAt,
          stripe_invoice_id: i.stripeInvoiceId,
          stripe_reference: i.stripeReference,
        })),
      );
    if (invoiceError) {
      await (supabaseAdmin as any).from("bookkeeping_vouchers").delete().eq("id", voucher.id);
      await (supabaseAdmin as any).from("revenue_journals").delete().eq("id", journal.id);
      throw new Error(
        invoiceError.message.includes("duplicate")
          ? "En eller flera fakturor ingår redan i en bokförd intäktsjournal."
          : invoiceError.message,
      );
    }

    return { ok: true as const, voucherNumber: voucher.voucher_number, postedAt: journalPayload.posted_at };
  });

export const saveRevenueJournalAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: Partial<RevenueJournalAccounts>) => ({
    stripe: (d.stripe ?? "").trim(),
    fees: (d.fees ?? "").trim(),
    sales: (d.sales ?? "").trim(),
    vat: (d.vat ?? "").trim(),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const value = {
      stripe: data.stripe || DEFAULT_ACCOUNTS.stripe,
      fees: data.fees || DEFAULT_ACCOUNTS.fees,
      sales: data.sales || DEFAULT_ACCOUNTS.sales,
      vat: data.vat || DEFAULT_ACCOUNTS.vat,
    };
    const { error } = await (supabaseAdmin as any)
      .from("admin_settings")
      .upsert({ key: ACCOUNTS_KEY, value, updated_at: new Date().toISOString(), updated_by: context.userId });
    if (error) throw new Error(error.message);
    return { ok: true as const, accounts: value };
  });
