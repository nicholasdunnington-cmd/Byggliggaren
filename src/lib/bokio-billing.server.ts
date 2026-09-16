/**
 * Bokio revenue-share reporting.
 *
 * Revenue share = 20 % of net subscription revenue (excl. VAT) for customers
 * that are connected to Bokio, counted from the day they connected.
 */

const SHARE_RATE = 0.2;

const MONTHS_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const QUARTER_LABELS: Record<number, string> = {
  1: "January - March",
  2: "April - June",
  3: "July - September",
  4: "October - December",
};

export function currentQuarter(now = new Date()) {
  return { year: now.getUTCFullYear(), quarter: Math.floor(now.getUTCMonth() / 3) + 1 };
}

/** Quarter that just ended relative to `now` (the one to invoice). */
export function previousQuarter(now = new Date()) {
  const { year, quarter } = currentQuarter(now);
  return quarter === 1 ? { year: year - 1, quarter: 4 } : { year, quarter: quarter - 1 };
}

export function quarterBounds(year: number, quarter: number) {
  const startMonth = (quarter - 1) * 3;
  const start = new Date(Date.UTC(year, startMonth, 1));
  const end = new Date(Date.UTC(year, startMonth + 3, 1));
  const months = [0, 1, 2].map((i) => {
    const d = new Date(Date.UTC(year, startMonth + i, 1));
    return {
      key: d.toISOString().slice(0, 7),
      label: `${MONTHS_EN[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
    };
  });
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    months,
    label: QUARTER_LABELS[quarter]!,
    ended: Date.now() >= end.getTime(),
    /** Day 1 after the quarter ended — the run date. */
    runDate: end.toISOString().slice(0, 10),
  };
}

export async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}

export interface BokioBillingReport {
  year: number;
  quarter: number;
  periodLabel: string;
  runDate: string;
  ended: boolean;
  shareRatePercent: number;
  clientCount: number;
  clients: {
    email: string;
    connectedAt: string;
    grossOre: number;
    netOre: number;
    shareOre: number;
  }[];
  months: {
    key: string;
    label: string;
    grossOre: number;
    netOre: number;
    shareOre: number;
    invoiceCount: number;
  }[];
  totals: { grossOre: number; netOre: number; shareOre: number; invoiceCount: number };
}

export async function buildBokioBillingReport(
  year: number,
  quarter: number,
): Promise<BokioBillingReport> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const bounds = quarterBounds(year, quarter);

  const { data: connections } = await (supabaseAdmin as any)
    .from("bokio_connections")
    .select("user_id, created_at");

  const conns = ((connections ?? []) as any[]).filter(
    (c) => new Date(c.created_at).getTime() < new Date(bounds.endIso).getTime(),
  );
  const userIds = conns.map((c) => c.user_id as string);
  const connectedAt = new Map<string, string>(conns.map((c) => [c.user_id, c.created_at]));

  let profiles: any[] = [];
  let receipts: any[] = [];
  if (userIds.length) {
    const [{ data: p }, { data: r }] = await Promise.all([
      (supabaseAdmin as any).from("profiles").select("id, email").in("id", userIds),
      (supabaseAdmin as any)
        .from("receipts")
        .select("user_id, amount, created_at")
        .in("user_id", userIds)
        .gt("amount", 0)
        .gte("created_at", bounds.startIso)
        .lt("created_at", bounds.endIso),
    ]);
    profiles = p ?? [];
    receipts = r ?? [];
  }

  const emailById = new Map<string, string>(profiles.map((p) => [p.id, p.email ?? "–"]));

  const split = (grossOre: number) => {
    const netOre = Math.round(grossOre / 1.25);
    return { netOre, shareOre: Math.round(netOre * SHARE_RATE) };
  };

  const perMonth = new Map<string, { grossOre: number; invoiceCount: number }>();
  const perClient = new Map<string, number>();

  for (const r of receipts) {
    const conn = connectedAt.get(r.user_id);
    // Only revenue earned while the customer was connected to Bokio.
    if (!conn || new Date(r.created_at).getTime() < new Date(conn).getTime()) continue;
    const key = String(r.created_at).slice(0, 7);
    const cur = perMonth.get(key) ?? { grossOre: 0, invoiceCount: 0 };
    cur.grossOre += Number(r.amount) || 0;
    cur.invoiceCount += 1;
    perMonth.set(key, cur);
    perClient.set(r.user_id, (perClient.get(r.user_id) ?? 0) + (Number(r.amount) || 0));
  }

  const months = bounds.months.map((m) => {
    const agg = perMonth.get(m.key) ?? { grossOre: 0, invoiceCount: 0 };
    const s = split(agg.grossOre);
    return { ...m, grossOre: agg.grossOre, invoiceCount: agg.invoiceCount, ...s };
  });

  const clients = conns
    .map((c) => {
      const grossOre = perClient.get(c.user_id) ?? 0;
      const s = split(grossOre);
      return {
        email: emailById.get(c.user_id) ?? "–",
        connectedAt: c.created_at,
        grossOre,
        ...s,
      };
    })
    .sort((a, b) => b.grossOre - a.grossOre);

  const grossOre = months.reduce((s, m) => s + m.grossOre, 0);
  const totals = {
    grossOre,
    invoiceCount: months.reduce((s, m) => s + m.invoiceCount, 0),
    ...split(grossOre),
  };

  return {
    year,
    quarter,
    periodLabel: bounds.label,
    runDate: bounds.runDate,
    ended: bounds.ended,
    shareRatePercent: SHARE_RATE * 100,
    clientCount: conns.length,
    clients,
    months,
    totals,
  };
}
