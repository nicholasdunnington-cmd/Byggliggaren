import type { createStripeClient } from './stripe.server';
import { CONSTRUCTION_ADDON_GROSS_ORE, CONSTRUCTION_ADDON_KEY, CONSTRUCTION_ADDON_NAME } from './construction-addon';
/** Only transfers the sales lookup key. Never updates a subscription or an old price. */
export async function ensureConstructionAddonPrice(stripe: ReturnType<typeof createStripeClient>) {
  const existing = await stripe.prices.list({ lookup_keys: [CONSTRUCTION_ADDON_KEY], active: true, limit: 1 });
  const found = existing.data[0];
  if (found?.unit_amount === CONSTRUCTION_ADDON_GROSS_ORE && found.currency === 'sek' && found.recurring?.interval === 'month' && found.tax_behavior === 'inclusive') return found;
  const product = found ? (typeof found.product === 'string' ? found.product : found.product.id) : (await stripe.products.create({ name: `Byggliggaren – ${CONSTRUCTION_ADDON_NAME}`, description: 'Arbetsmiljö, dokument och dagliga byggdagboksrapporter. 229 kr/mån exkl. moms per projekt.' })).id;
  return stripe.prices.create({ product, currency: 'sek', unit_amount: CONSTRUCTION_ADDON_GROSS_ORE, tax_behavior: 'inclusive', recurring: { interval: 'month' }, lookup_key: CONSTRUCTION_ADDON_KEY, transfer_lookup_key: true });
}
