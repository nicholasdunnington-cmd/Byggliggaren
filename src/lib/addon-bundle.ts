// Browser-safe rules for buying the construction add-on together with the project.
import { CONSTRUCTION_ADDON_GROSS_ORE, CONSTRUCTION_ADDON_NET } from "./construction-addon";

export const PROJECT_NET = 299;
export const PROJECT_GROSS_ORE = 37375;
export const BUNDLED_ADDON_MARK = "documents";
/** Stored add-on status after the add-on alone was removed from a shared subscription. */
export const BUNDLE_ENDING_STATUS = "bundle_ending";

const kr = (ore: number) => (ore / 100).toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Only ordinary construction projects can add the add-on at activation; it is charged directly, without trial. */
export function canBundleAddon(project: { site_brand?: string | null; industry?: string | null; documents_addon_active?: boolean | null; documents_addon_subscription_id?: string | null }) {
  return project.site_brand === "byggliggaren"
    && (project.industry ?? "bygg") === "bygg"
    && project.documents_addon_active !== true
    && !project.documents_addon_subscription_id;
}

export function activationPrice(withAddon: boolean, addonCodeNet?: number | null) {
  // A customer code only replaces the add-on's price; the project price stays.
  const addonNet = addonCodeNet && addonCodeNet > 0 ? addonCodeNet : CONSTRUCTION_ADDON_NET;
  const net = PROJECT_NET + (withAddon ? addonNet : 0);
  const grossOre = PROJECT_GROSS_ORE + (withAddon ? (addonNet === CONSTRUCTION_ADDON_NET ? CONSTRUCTION_ADDON_GROSS_ORE : addonNet * 125) : 0);
  return { net, grossOre, netLabel: `${net} kr/mån exkl. moms`, grossLabel: `${kr(grossOre)} kr inkl. moms` };
}

type Item = { id?: string; price?: { id?: string; unit_amount?: number | null } | null; current_period_end?: number };
type Sub = { metadata?: Record<string, string> | null; items?: { data?: Item[] } | null };

export function isBundledSubscription(subscription: Sub | null | undefined) {
  return subscription?.metadata?.["bundledAddon"] === BUNDLED_ADDON_MARK;
}

/** The add-on row of a shared subscription, or null once the add-on has been removed from it. */
export function bundledAddonItem<T extends Sub>(subscription: T | null | undefined): NonNullable<NonNullable<T["items"]>["data"]>[number] | null {
  if (!isBundledSubscription(subscription)) return null;
  const priceId = subscription?.metadata?.["bundledAddonPrice"];
  if (!priceId) return null;
  return (subscription?.items?.data ?? []).find((item) => item.price?.id === priceId) ?? null;
}

type Line = { amount?: number | null; description?: string | null; pricing?: { price_details?: { price?: string | { id?: string } | null } | null } | null };

/** Share of a paid invoice that belongs to the add-on, scaled so discounts are split proportionally. */
export function addonShareOfInvoice(lines: Line[], paidAmount: number, addonPriceId: string | null | undefined, addonName: string) {
  let total = 0;
  let addon = 0;
  for (const line of lines) {
    const amount = Number(line.amount ?? 0);
    if (amount <= 0) continue;
    total += amount;
    const price = line.pricing?.price_details?.price;
    const id = typeof price === "string" ? price : price?.id;
    if ((addonPriceId && id === addonPriceId) || (line.description ?? "").includes(addonName)) addon += amount;
  }
  if (!addon || !total) return 0;
  return Math.min(paidAmount, Math.round((paidAmount * addon) / total));
}

const key = (projectId: string) => `addon-at-activation:${projectId}`;
export function rememberAddonChoice(projectId: string, wanted: boolean) {
  try { wanted ? localStorage.setItem(key(projectId), "1") : localStorage.removeItem(key(projectId)); } catch { /* private mode */ }
}
export function readAddonChoice(projectId: string) {
  try { return localStorage.getItem(key(projectId)) === "1"; } catch { return false; }
}
