import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type CouponDef = { code: string; percent: number; enabled: boolean };

export const DEFAULT_COUPONS: CouponDef[] = [
  { code: "TESTA20", percent: 20, enabled: true },
];

const SETTINGS_KEY = "coupons";

export function normalizeCode(code: string) {
  return (code ?? "").trim().toUpperCase();
}

export async function listCoupons(): Promise<CouponDef[]> {
  const { data } = await (supabaseAdmin as any)
    .from("admin_settings")
    .select("value")
    .eq("key", SETTINGS_KEY)
    .maybeSingle();
  const list = (data?.value as { list?: CouponDef[] } | null)?.list;
  if (!Array.isArray(list) || list.length === 0) return DEFAULT_COUPONS;
  return list
    .filter((c) => c && typeof c.code === "string")
    .map((c) => ({
      code: normalizeCode(c.code),
      percent: Math.max(0, Math.min(100, Number(c.percent) || 0)),
      enabled: c.enabled !== false,
    }));
}

export async function saveCoupons(list: CouponDef[], userId: string) {
  const clean = list
    .filter((c) => normalizeCode(c.code).length > 0)
    .map((c) => ({
      code: normalizeCode(c.code),
      percent: Math.max(0, Math.min(100, Math.round(Number(c.percent) || 0))),
      enabled: c.enabled !== false,
    }));
  const { error } = await (supabaseAdmin as any).from("admin_settings").upsert({
    key: SETTINGS_KEY,
    value: { list: clean },
    updated_at: new Date().toISOString(),
    updated_by: userId,
  });
  if (error) throw new Error(error.message);
  return clean;
}

/** Returns the discount percent for a code, or null if unknown/disabled. */
export async function resolveCouponPercent(code: string): Promise<number | null> {
  const wanted = normalizeCode(code);
  if (!wanted) return null;
  const list = await listCoupons();
  const found = list.find((c) => c.code === wanted && c.enabled && c.percent > 0);
  return found ? found.percent : null;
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
