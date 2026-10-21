import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { campaignSites } from "./coupon-campaign";
import type { SiteBrand } from "./site-brand";

export type CouponDef = {
  code: string;
  percent: number;
  enabled: boolean;
  /** Gratis provperiod i dagar (kort krävs, inget dras förrän perioden tar slut). */
  trialDays?: number;
  /** Max antal inlösen totalt. Saknas = obegränsat. */
  maxRedemptions?: number;
  /** Antal hittills inlösta (räknas upp vid checkout). */
  redeemed?: number;
  /** Sajter där kampanjens besökarerbjudande visas. */
  sites?: SiteBrand[];
};

export const DEFAULT_COUPONS: CouponDef[] = [
  { code: "TESTA20", percent: 20, enabled: false },
  { code: "GRATIS14", percent: 0, enabled: true, trialDays: 14, maxRedemptions: 100, redeemed: 0 },
];

const SETTINGS_KEY = "coupons";

export function normalizeCode(code: string) {
  return (code ?? "").trim().toUpperCase();
}

function cleanCoupon(c: CouponDef): CouponDef {
  return {
    code: normalizeCode(c.code),
    percent: Math.max(0, Math.min(100, Math.round(Number(c.percent) || 0))),
    enabled: c.enabled !== false,
    sites: campaignSites(c),
    ...(c.trialDays ? { trialDays: Math.max(1, Math.round(Number(c.trialDays))) } : {}),
    ...(c.maxRedemptions ? { maxRedemptions: Math.max(1, Math.round(Number(c.maxRedemptions))) } : {}),
    redeemed: Math.max(0, Math.round(Number(c.redeemed) || 0)),
  };
}

export async function listCoupons(): Promise<CouponDef[]> {
  const { data } = await (supabaseAdmin as any)
    .from("admin_settings")
    .select("value")
    .eq("key", SETTINGS_KEY)
    .maybeSingle();
  const list = (data?.value as { list?: CouponDef[] } | null)?.list;
  if (!Array.isArray(list)) return DEFAULT_COUPONS.map(cleanCoupon);
  return list.filter((c) => c && typeof c.code === "string").map(cleanCoupon);
}

export async function saveCoupons(list: CouponDef[], userId: string) {
  const clean = list.filter((c) => normalizeCode(c.code).length > 0).map(cleanCoupon);
  const { error } = await (supabaseAdmin as any).from("admin_settings").upsert({
    key: SETTINGS_KEY,
    value: { list: clean },
    updated_at: new Date().toISOString(),
    updated_by: userId,
  });
  if (error) throw new Error(error.message);
  return clean;
}

/** Returns the coupon definition for a code, or null if unknown/disabled/exhausted. */
export async function resolveCoupon(code: string): Promise<CouponDef | null> {
  const wanted = normalizeCode(code);
  if (!wanted) return null;
  const list = await listCoupons();
  const found = list.find((c) => c.code === wanted && c.enabled);
  if (!found) return null;
  if (!found.trialDays && found.percent <= 0) return null;
  if (found.maxRedemptions && (found.redeemed ?? 0) >= found.maxRedemptions) return null;
  return found;
}

/** Returns the discount percent for a code, or null if unknown/disabled. */
export async function resolveCouponPercent(code: string): Promise<number | null> {
  const found = await resolveCoupon(code);
  return found && found.percent > 0 ? found.percent : null;
}

/**
 * Räknar upp inlösen-räknaren för en kupong. Anropas när en checkout-session
 * skapats med kupongen, så maxRedemptions-taket faktiskt gäller.
 */
export async function incrementCouponRedemption(code: string): Promise<void> {
  const wanted = normalizeCode(code);
  if (!wanted) return;
  const list = await listCoupons();
  const idx = list.findIndex((c) => c.code === wanted);
  if (idx < 0) return;
  list[idx] = { ...list[idx], redeemed: (list[idx].redeemed ?? 0) + 1 };
  await (supabaseAdmin as any).from("admin_settings").upsert({
    key: SETTINGS_KEY,
    value: { list },
    updated_at: new Date().toISOString(),
  });
}

/**
 * Finds (or creates) a Stripe coupon that gives `percent` off for one month only.
 * duration: "once" means only the first invoice is discounted – month 2 is full price.
 */
export async function ensureStripeOnceCoupon(
  stripe: any,
  percent: number,
): Promise<string> {
  const id = `bl_first_month_${percent}`;
  try {
    const existing = await stripe.coupons.retrieve(id);
    if (existing && !existing.deleted) return existing.id;
  } catch {
    // not found – create below
  }
  const created = await stripe.coupons.create({
    id,
    percent_off: percent,
    duration: "once",
    name: `${percent}% rabatt första månaden`,
  });
  return created.id;
}
