/** Browser-safe helpers for filtering admin receipts by paying customer (project owner account). */
export type ReceiptLike = {
  user_id: string | null;
  owner_email: string | null;
  huvudentreprenor?: string | null;
  amount: number | null;
  currency: string | null;
  created_at: string;
};

export type ReceiptCustomer = {
  key: string;
  email: string | null;
  companies: string[];
  count: number;
  label: string;
};

export function receiptCustomerKey(r: Pick<ReceiptLike, "user_id" | "owner_email">): string {
  if (r.user_id) return `u:${r.user_id}`;
  if (r.owner_email) return `e:${r.owner_email.trim().toLowerCase()}`;
  return "unknown";
}

/** One entry per paying account, sorted by label, with every company name used on its receipts. */
export function listReceiptCustomers(receipts: ReceiptLike[]): ReceiptCustomer[] {
  const map = new Map<string, { email: string | null; companies: Set<string>; count: number }>();
  for (const r of receipts) {
    const key = receiptCustomerKey(r);
    const entry = map.get(key) ?? { email: r.owner_email ?? null, companies: new Set<string>(), count: 0 };
    entry.count++;
    if (!entry.email && r.owner_email) entry.email = r.owner_email;
    const company = r.huvudentreprenor?.trim();
    if (company) entry.companies.add(company);
    map.set(key, entry);
  }
  return [...map.entries()]
    .map(([key, e]) => {
      const companies = [...e.companies].sort((a, b) => a.localeCompare(b, "sv-SE"));
      const who = e.email ?? "Okänd kund";
      const label = companies.length ? `${companies.join(", ")} – ${who}` : who;
      return { key, email: e.email, companies, count: e.count, label };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "sv-SE"));
}

export function filterReceiptsByCustomer<T extends ReceiptLike>(receipts: T[], customerKey: string | null): T[] {
  if (!customerKey) return receipts;
  return receipts.filter((r) => receiptCustomerKey(r) === customerKey);
}

/** Sum per currency (amounts in minor units). */
export function sumReceipts(receipts: ReceiptLike[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of receipts) {
    if (r.amount == null || !r.currency) continue;
    const c = r.currency.toLowerCase();
    out[c] = (out[c] ?? 0) + r.amount;
  }
  return out;
}
