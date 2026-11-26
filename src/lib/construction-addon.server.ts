import type { createStripeClient } from './stripe.server';
import { CONSTRUCTION_ADDON_GROSS_ORE, CONSTRUCTION_ADDON_KEY, CONSTRUCTION_ADDON_NAME } from './construction-addon';
const PRODUCT_NAME = `Byggliggaren – ${CONSTRUCTION_ADDON_NAME}`;
const PRODUCT_DESCRIPTION = 'Arbetsmiljö, dokument och dagliga rapporter i entreprenaddagboken. Tillägg per projekt.';
/** Only transfers the sales lookup key. Never updates a subscription or an old price. */
export async function ensureConstructionAddonPrice(stripe: ReturnType<typeof createStripeClient>) {
  const existing = await stripe.prices.list({ lookup_keys: [CONSTRUCTION_ADDON_KEY], active: true, limit: 1 });
  const found = existing.data[0];
  const product = found ? (typeof found.product === 'string' ? found.product : found.product.id) : (await stripe.products.create({ name: PRODUCT_NAME, description: PRODUCT_DESCRIPTION })).id;
  if (found) {
    // The invoice row shows the product name, so keep it in step with the name used on the site.
    try {
      const current = await stripe.products?.retrieve(product);
      if (current && current.name !== PRODUCT_NAME) await stripe.products.update(product, { name: PRODUCT_NAME, description: PRODUCT_DESCRIPTION });
    } catch { /* a naming miss must never stop a purchase */ }
  }
  if (found?.unit_amount === CONSTRUCTION_ADDON_GROSS_ORE && found.currency === 'sek' && found.recurring?.interval === 'month' && found.tax_behavior === 'inclusive') return found;
  return stripe.prices.create({ product, currency: 'sek', unit_amount: CONSTRUCTION_ADDON_GROSS_ORE, tax_behavior: 'inclusive', recurring: { interval: 'month' }, lookup_key: CONSTRUCTION_ADDON_KEY, transfer_lookup_key: true });
}
