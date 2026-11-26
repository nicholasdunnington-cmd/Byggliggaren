/** Sales price only: existing subscriptions always keep their own Stripe price. */
export const CONSTRUCTION_ADDON_NET = 229;
export const CONSTRUCTION_ADDON_GROSS_ORE = 28625;
export const CONSTRUCTION_ADDON_KEY = 'byggliggaren_documents_addon_monthly_vat';
export const CONSTRUCTION_ADDON_NAME = 'Arbetsmiljö & Entreprenaddagbok';
export function addonBillingLabel(grossOre: number | null | undefined) {
  if (grossOre == null) return 'Ditt befintliga pris gäller så länge tillägget hålls aktivt';
  const net = grossOre / 125;
  return `${net.toLocaleString('sv-SE')} kr/mån exkl. moms (${(grossOre / 100).toLocaleString('sv-SE', {minimumFractionDigits: 2})} kr inkl. moms)`;
}
