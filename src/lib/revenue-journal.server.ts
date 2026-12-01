import { createStripeClient, getStripeErrorMessage, type StripeEnv } from "@/lib/stripe.server";
import { stripeCostOre } from "@/lib/revenue-journal-fees";

export const ACCOUNTS_KEY = "revenue_journal_accounts";

export const DEFAULT_ACCOUNTS = {
  stripe: "1941",
  fees: "6571",
  sales: "3001",
  vat: "2611",
};

export type RevenueJournalAccounts = typeof DEFAULT_ACCOUNTS;

export async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}

export function normalizeMonth(input: string): string {
  return /^\d{4}-\d{2}$/.test(input) ? input : new Date().toISOString().slice(0, 7);
}

export function monthBounds(month: string) {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  const lastDay = new Date(Date.UTC(y, m, 0));
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    firstDate: start.toISOString().slice(0, 10),
    lastDate: lastDay.toISOString().slice(0, 10),
    startUnix: Math.floor(start.getTime() / 1000),
    endUnix: Math.floor(end.getTime() / 1000),
    ended: Date.now() >= end.getTime(),
  };
}

const MONTHS_SV = [
  "Januari", "Februari", "Mars", "April", "Maj", "Juni",
  "Juli", "Augusti", "September", "Oktober", "November", "December",
];

export function monthLabelSv(month: string) {
  const [y, m] = month.split("-");
  return `${MONTHS_SV[Number(m) - 1]} ${y}`;
}

export function splitVat(gross: number) {
  const net = Math.round(gross / 1.25);
  return { net, vat: gross - net };
}

async function loadAccounts(supabaseAdmin: any): Promise<RevenueJournalAccounts> {
  const { data } = await supabaseAdmin
    .from("admin_settings")
    .select("value")
    .eq("key", ACCOUNTS_KEY)
    .maybeSingle();
  const v = (data?.value ?? {}) as Partial<RevenueJournalAccounts>;
  return {
    stripe: v.stripe || DEFAULT_ACCOUNTS.stripe,
    fees: v.fees || DEFAULT_ACCOUNTS.fees,
    sales: v.sales || DEFAULT_ACCOUNTS.sales,
    vat: v.vat || DEFAULT_ACCOUNTS.vat,
  };
}

type StripeMonth = {
  ok: boolean;
  error?: string;
  fees: number;
  gross: number;
  net: number;
  transactions: { id: string; type: string; amount: number; fee: number; net: number; created: string; invoice: string | null }[];
};

async function fetchStripeMonth(environment: StripeEnv, month: string): Promise<StripeMonth> {
  const { startUnix, endUnix } = monthBounds(month);
  try {
    const stripe = createStripeClient(environment);
    let fees = 0;
    let gross = 0;
    let net = 0;
    const transactions: StripeMonth["transactions"] = [];
    let startingAfter: string | undefined;
    for (let page = 0; page < 10; page++) {
      const txs = await stripe.balanceTransactions.list({
        limit: 100,
        created: { gte: startUnix, lt: endUnix },
        expand: ["data.source"],
        ...(startingAfter ? { starting_after: startingAfter } : {}),
      });
      for (const t of txs.data) {
        fees += stripeCostOre(t);
        gross += t.amount;
        net += t.net;
        const source = t.source as any;
        const invoice = source && typeof source === "object"
          ? (typeof source.invoice === "string" ? source.invoice : source.invoice?.id ?? null)
          : null;
        transactions.push({
          id: t.id,
          type: t.type,
          amount: t.amount,
          fee: t.fee,
          net: t.net,
          created: new Date(t.created * 1000).toISOString(),
          invoice: invoice ?? null,
        });
      }
      if (!txs.has_more || txs.data.length === 0) break;
      startingAfter = txs.data[txs.data.length - 1]?.id;
    }
    return { ok: true, fees, gross, net, transactions };
  } catch (error) {
    return { ok: false, error: getStripeErrorMessage(error), fees: 0, gross: 0, net: 0, transactions: [] };
  }
}

/** List all months with revenue plus their journal status. */

export async function buildJournal(month: string, environment: StripeEnv) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const bounds = monthBounds(month);
  const accounts = await loadAccounts(supabaseAdmin);

  const { data: journal } = await (supabaseAdmin as any)
    .from("revenue_journals")
    .select("*")
    .eq("period_month", bounds.firstDate)
    .maybeSingle();

  const posted = journal?.status === "posted";

  let invoices: any[] = [];
  if (posted) {
    const { data } = await (supabaseAdmin as any)
      .from("revenue_journal_invoices")
      .select("receipt_id, receipt_number, gross_amount, vat_amount, net_amount, paid_at, stripe_invoice_id, stripe_reference")
      .eq("journal_id", journal.id)
      .order("receipt_number");
    invoices = (data ?? []).map((i: any) => ({
      receiptId: i.receipt_id,
      receiptNumber: i.receipt_number,
      gross: i.gross_amount / 100,
      vat: i.vat_amount / 100,
      net: i.net_amount / 100,
      paidAt: i.paid_at,
      stripeInvoiceId: i.stripe_invoice_id,
      stripeReference: i.stripe_reference,
      alreadyPosted: false,
    }));
  }

  const stripe = posted
    ? {
        ok: true,
        fees: journal.stripe_fees,
        gross: journal.gross_amount,
        net: journal.stripe_net,
        transactions: ((journal.stripe_evidence as any)?.transactions ?? []) as StripeMonth["transactions"],
        error: undefined as string | undefined,
      }
    : await fetchStripeMonth(environment, month);

  let issues: string[] = [];

  if (!posted) {
    const { data: receipts } = await (supabaseAdmin as any)
      .from("receipts")
      .select("id, receipt_number, amount, currency, created_at, stripe_invoice_id")
      .gt("amount", 0)
      .gte("created_at", bounds.startIso)
      .lt("created_at", bounds.endIso)
      .order("receipt_number");

    const ids = ((receipts ?? []) as any[]).map((r) => r.id);
    let claimed = new Map<string, string>();
    if (ids.length) {
      const { data: existing } = await (supabaseAdmin as any)
        .from("revenue_journal_invoices")
        .select("receipt_id, journal_id")
        .in("receipt_id", ids);
      claimed = new Map(((existing ?? []) as any[]).map((e) => [e.receipt_id, e.journal_id]));
    }

    const txByInvoice = new Map<string, StripeMonth["transactions"][number]>();
    for (const t of stripe.transactions) {
      if (t.invoice) txByInvoice.set(t.invoice, t);
    }

    invoices = ((receipts ?? []) as any[]).map((r) => {
      const gross = Number(r.amount) || 0;
      const split = splitVat(gross);
      const tx = r.stripe_invoice_id ? txByInvoice.get(r.stripe_invoice_id) : undefined;
      return {
        receiptId: r.id,
        receiptNumber: r.receipt_number,
        gross: gross / 100,
        vat: split.vat / 100,
        net: split.net / 100,
        paidAt: r.created_at,
        stripeInvoiceId: r.stripe_invoice_id ?? null,
        stripeReference: tx?.id ?? null,
        alreadyPosted: claimed.has(r.id) && claimed.get(r.id) !== journal?.id,
      };
    });

    if (!stripe.ok) issues.push(`Stripe-underlaget kunde inte hämtas: ${stripe.error}`);
    if (!bounds.ended) issues.push("Månaden är inte avslutad ännu.");
    if (!invoices.length) issues.push("Inga fakturor finns för månaden.");
    const missingEvidence = invoices.filter((i) => !i.stripeInvoiceId);
    if (missingEvidence.length) {
      issues.push(
        `${missingEvidence.length} faktura(or) saknar underlag/Stripe-referens: ${missingEvidence
          .map((i) => i.receiptNumber ?? "utan nummer")
          .join(", ")}.`,
      );
    }
    const dupes = invoices.filter((i) => i.alreadyPosted);
    if (dupes.length) {
      issues.push(
        `${dupes.length} faktura(or) ingår redan i en annan intäktsjournal: ${dupes
          .map((i) => i.receiptNumber ?? "utan nummer")
          .join(", ")}.`,
      );
    }
    if (stripe.ok && stripe.fees > 0 && stripe.transactions.length === 0) {
      issues.push("Stripe-kostnader kan inte matchas mot månadens Stripe-underlag.");
    }
  }

  const grossOre = invoices.reduce((s, i) => s + Math.round(i.gross * 100), 0);
  const vatOre = invoices.reduce((s, i) => s + Math.round(i.vat * 100), 0);
  const netOre = invoices.reduce((s, i) => s + Math.round(i.net * 100), 0);
  const feesOre = stripe.ok ? stripe.fees : 0;
  const stripeNetOre = grossOre - feesOre;

  const entryLines = [
    { account: accounts.stripe, label: "Stripe-konto", debit: stripeNetOre / 100, credit: 0 },
    { account: accounts.fees, label: "Stripe-kostnader", debit: feesOre / 100, credit: 0 },
    { account: accounts.sales, label: "Försäljning (netto)", debit: 0, credit: netOre / 100 },
    { account: accounts.vat, label: "Utgående moms", debit: 0, credit: vatOre / 100 },
  ].filter((l) => l.debit !== 0 || l.credit !== 0);

  const totalDebit = entryLines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = entryLines.reduce((s, l) => s + l.credit, 0);
  const balanced = Math.abs(totalDebit - totalCredit) < 0.005 && totalDebit > 0;
  if (!posted && !balanced) issues.push("Debet och kredit balanserar inte.");

  return {
    month,
    label: `Intäktsjournal – ${monthLabelSv(month)}`,
    status: (posted ? "posted" : bounds.ended ? "ready" : "ongoing") as "posted" | "ready" | "ongoing",
    voucherDate: bounds.lastDate,
    accounts,
    invoices,
    totals: {
      gross: grossOre / 100,
      vat: vatOre / 100,
      net: netOre / 100,
      stripeFees: feesOre / 100,
      stripeNet: stripeNetOre / 100,
      invoiceCount: invoices.length,
    },
    stripe: {
      ok: stripe.ok,
      error: stripe.error ?? null,
      transactionCount: stripe.transactions.length,
      transactions: stripe.transactions.slice(0, 200).map((t) => ({
        id: t.id,
        type: t.type,
        amount: t.amount / 100,
        fee: t.fee / 100,
        created: t.created,
        invoice: t.invoice,
      })),
    },
    entryLines,
    totalDebit,
    totalCredit,
    balanced,
    issues,
    canPost: !posted && issues.length === 0 && balanced,
    posted,
    voucherNumber: journal?.voucher_number ?? null,
    postedAt: journal?.posted_at ?? null,
    voucherId: journal?.voucher_id ?? null,
    journalId: journal?.id ?? null,
    ore: { grossOre, vatOre, netOre, feesOre, stripeNetOre },
    rawTransactions: stripe.transactions,
  };
}

