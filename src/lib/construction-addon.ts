/** Sales price only: existing subscriptions always keep their own Stripe price. */
export const CONSTRUCTION_ADDON_NET = 229;
export const CONSTRUCTION_ADDON_GROSS_ORE = 28625;
export const CONSTRUCTION_ADDON_KEY = 'byggliggaren_documents_addon_monthly_vat';
export const CONSTRUCTION_ADDON_NAME = 'Arbetsmiljö & Entreprenaddagbok';
/** Outreach copy: the add-on is always an optional extra, never called "byggdagbok" and never with a trial or offer. */
export const ADDON_MAIL_LINE = `Som valfritt tillägg finns ${CONSTRUCTION_ADDON_NAME} för ${CONSTRUCTION_ADDON_NET} kr/mån exkl. moms. Dokumentera dagens arbete, ändringar och hinder med text och foton, medan väder och närvaro per företag fylls i automatiskt – ett samlat underlag vid frågor om vad som gjorts och när. Digital skyddsrond ger BAS-U och skyddsombud en anpassningsbar checklista med avvikelser, åtgärdsansvarig och tidsfrist. Ett godkänt PDF-protokoll sparas automatiskt i Entreprenaddagboken, så dokumentationen och uppföljningen finns på samma ställe. Verktygen stödjer er egen dokumentation; arbetsmiljöansvaret ligger kvar hos kunden och de ansvariga rollerna.`;
export const ADDON_MAIL_LINE_SHORT = `Som valfritt tillägg finns även en entreprenaddagbok och digital skyddsrond för ${CONSTRUCTION_ADDON_NET} kr/mån exkl. moms. Samla dagens arbete, foton och godkända PDF-protokoll i samma dagbok för enklare uppföljning. Arbetsmiljöansvaret ligger kvar hos kunden och de ansvariga rollerna.`;
export function addonBillingLabel(grossOre: number | null | undefined) {
  if (grossOre == null) return 'Ditt befintliga pris gäller så länge tillägget hålls aktivt';
  const net = grossOre / 125;
  return `${net.toLocaleString('sv-SE')} kr/mån exkl. moms (${(grossOre / 100).toLocaleString('sv-SE', {minimumFractionDigits: 2})} kr inkl. moms)`;
}
