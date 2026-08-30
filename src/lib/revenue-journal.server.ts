import { createStripeClient, getStripeErrorMessage, type StripeEnv } from "@/lib/stripe.server";

const ACCOUNTS_KEY = "revenue_journal_accounts";

const DEFAULT_ACCOUNTS = {
  stripe: "1941",
  fees: "6571",
  sales: "3001",
  vat: "2611",
};

export type RevenueJournalAccounts = typeof DEFAULT_ACCOUNTS;

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}

function normalizeMonth(input: string): string {
  return /^\d{4}-\d{2}$/.test(input) ? input : new Date().toISOString().slice(0, 7);
}

function monthBounds(month: string) {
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

function splitVat(gross: number) {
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
        fees += t.fee;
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
