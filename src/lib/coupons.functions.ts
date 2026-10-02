import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const checkCouponCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { code: string }) => ({ code: String(d?.code ?? "").slice(0, 64) }))
  .handler(async ({ data }) => {
    const { resolveCoupon, normalizeCode } = await import("@/lib/coupons.server");
    const coupon = await resolveCoupon(data.code);
    if (!coupon) return { valid: false as const };
    return {
      valid: true as const,
      code: normalizeCode(data.code),
      percent: coupon.percent,
      trialDays: coupon.trialDays ?? 0,
    };
  });

export const adminListCoupons = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdminUser } = await import("@/lib/coupons-admin.server");
    await assertAdminUser(context.supabase, context.userId);
    const { listCoupons } = await import("@/lib/coupons.server");
    return listCoupons();
  });

export const adminSaveCoupons = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { list: { code: string; percent: number; enabled: boolean; trialDays?: number; maxRedemptions?: number; redeemed?: number }[] }) => ({
    list: Array.isArray(d?.list) ? d.list.slice(0, 50) : [],
  }))
  .handler(async ({ data, context }) => {
    const { assertAdminUser } = await import("@/lib/coupons-admin.server");
    await assertAdminUser(context.supabase, context.userId);
    const { saveCoupons } = await import("@/lib/coupons.server");
    return saveCoupons(data.list, context.userId);
  });
