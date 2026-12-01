/**
 * Stripe charges two kinds of costs: the fee on each card payment (`fee`) and
 * separate balance transactions for billing/invoicing and similar services,
 * where `fee` is 0 and the cost is the negative `amount`.
 */
const SEPARATE_FEE_TYPES = new Set(["stripe_fee", "stripe_fx_fee", "tax_fee", "network_cost"]);

export type StripeCostInput = { type: string; amount: number; fee: number };

/** Cost in öre that one Stripe balance transaction adds to the month's Stripe costs. */
export function stripeCostOre(t: StripeCostInput): number {
  return t.fee + (SEPARATE_FEE_TYPES.has(t.type) ? -t.amount : 0);
}

export function totalStripeCostOre(transactions: StripeCostInput[]): number {
  return transactions.reduce((sum, t) => sum + stripeCostOre(t), 0);
}
