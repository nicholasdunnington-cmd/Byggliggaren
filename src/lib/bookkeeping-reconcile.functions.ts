import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createStripeClient, getStripeErrorMessage, type StripeEnv } from "@/lib/stripe.server";
import { stripeCostOre } from "@/lib/revenue-journal-fees";

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}

const SETTINGS_KEY = "bank_reconciliation";

export const getStripeBalanceSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { environment: StripeEnv; year: string }) => ({
    environment: d.environment === "sandbox" ? ("sandbox" as const) : ("live" as const),
    year: /^\d{4}$/.test(d.year) ? d.year : String(new Date().getFullYear()),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    try {
      const stripe = createStripeClient(data.environment);
      const balance = await stripe.balance.retrieve();
      const sumBy = (list: { amount: number; currency: string }[]) =>
        list.reduce((s, b) => s + b.amount, 0) / 100;
      const currency = (balance.available[0]?.currency ?? "sek").toUpperCase();

      const from = Math.floor(Date.UTC(Number(data.year), 0, 1) / 1000);
      const to = Math.floor(Date.UTC(Number(data.year) + 1, 0, 1) / 1000);

      let feeTotal = 0;
      let grossTotal = 0;
      let netTotal = 0;
      let count = 0;
      let startingAfter: string | undefined;
      for (let page = 0; page < 10; page++) {
        const txs = await stripe.balanceTransactions.list({
          limit: 100,
          created: { gte: from, lt: to },
          ...(startingAfter ? { starting_after: startingAfter } : {}),
        });
        for (const t of txs.data) {
          feeTotal += stripeCostOre(t);
          grossTotal += t.amount;
          netTotal += t.net;
          count++;
        }
        if (!txs.has_more || txs.data.length === 0) break;
        startingAfter = txs.data[txs.data.length - 1]?.id;
      }

      return {
        ok: true as const,
        environment: data.environment,
        currency,
        available: sumBy(balance.available as any),
        pending: sumBy(balance.pending as any),
        fees: feeTotal / 100,
        gross: grossTotal / 100,
        net: netTotal / 100,
        transactions: count,
      };
    } catch (error) {
      return { ok: false as const, error: getStripeErrorMessage(error) };
    }
  });

export const getBankReconciliation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await (supabaseAdmin as any)
      .from("admin_settings")
      .select("value, updated_at")
      .eq("key", SETTINGS_KEY)
      .maybeSingle();
    const v = (data?.value ?? {}) as {
      lunar_balance?: number;
      lunar_updated_at?: string;
      reconciled_at?: string;
      reconciled_note?: string;
      history?: Record<string, { lunar: number; stripe: number | null; at: string }>;
    };
    const history = Object.entries(v.history ?? {})
      .map(([month, h]) => ({ month, lunar: h.lunar, stripe: h.stripe, at: h.at }))
      .sort((a, b) => a.month.localeCompare(b.month));
    return {
      history,
      lunar_balance: typeof v.lunar_balance === "number" ? v.lunar_balance : null,
      lunar_updated_at: v.lunar_updated_at ?? null,
      reconciled_at: v.reconciled_at ?? null,
      reconciled_note: v.reconciled_note ?? "",
    };
  });

export const saveBankReconciliation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { lunar_balance?: number | null; stripe_balance?: number | null; markReconciled?: boolean; note?: string }) => ({
    stripe_balance:
      d.stripe_balance === null || d.stripe_balance === undefined || Number.isNaN(Number(d.stripe_balance))
        ? null
        : Number(d.stripe_balance),
    lunar_balance:
      d.lunar_balance === null || d.lunar_balance === undefined || Number.isNaN(Number(d.lunar_balance))
        ? null
        : Number(d.lunar_balance),
    markReconciled: !!d.markReconciled,
    note: (d.note ?? "").slice(0, 500),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await (supabaseAdmin as any)
      .from("admin_settings")
      .select("value")
      .eq("key", SETTINGS_KEY)
      .maybeSingle();
    const prev = (existing?.value ?? {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const value: Record<string, unknown> = { ...prev };
    if (data.lunar_balance !== null) {
      value["lunar_balance"] = data.lunar_balance;
      value["lunar_updated_at"] = now;
    }
    if (data.markReconciled) {
      value["reconciled_at"] = now;
      value["reconciled_note"] = data.note;
      const lunar = data.lunar_balance ?? (typeof prev["lunar_balance"] === "number" ? (prev["lunar_balance"] as number) : null);
      if (lunar !== null) {
        const month = new Date().toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" }).slice(0, 7);
        const history = { ...((prev["history"] as Record<string, unknown>) ?? {}) };
        history[month] = { lunar, stripe: data.stripe_balance, at: now };
        value["history"] = history;
      }
    }
    const { error } = await (supabaseAdmin as any)
      .from("admin_settings")
      .upsert({ key: SETTINGS_KEY, value, updated_at: now, updated_by: context.userId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
