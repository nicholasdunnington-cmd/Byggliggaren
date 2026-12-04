import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { couponCampaignSite, selectCouponCampaign, type CouponCampaign } from "./coupon-campaign";
import type { SiteBrand } from "./site-brand";

export const checkCouponCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { code: string }) => ({ code: String(d?.code ?? "").slice(0, 64) }))
  .handler(async ({ data }) => {
    const { resolveCoupon, normalizeCode } = await import("@/lib/coupons.server");
    const { resolveAddonDeal } = await import("@/lib/construction-addon.server");
    const deal = resolveAddonDeal(data.code);
    if (deal) return { valid: true as const, code: deal.code, percent: 0, trialDays: 0, addonNet: deal.net };
    const coupon = await resolveCoupon(data.code);
    if (!coupon) return { valid: false as const };
    return {
      valid: true as const,
      code: normalizeCode(data.code),
      percent: coupon.percent,
      trialDays: coupon.trialDays ?? 0,
      addonNet: 0,
    };
  });

/** Öppen (utan inloggning): aktuellt kampanjerbjudande för besökar-popupen. */
export const getPublicCouponOffer = createServerFn({ method: "GET" })
  .inputValidator((d: { site?: SiteBrand }) => ({
    site: d?.site === "pizza" || d?.site === "personalloggen" ? d.site : "byggliggaren" as const,
  }))
  .handler(async ({ data }) => {
  const { getRequestHeader } = await import("@tanstack/react-start/server");
  const site = couponCampaignSite(getRequestHeader("x-forwarded-host") || getRequestHeader("host") || "", data.site);
  const { listCoupons } = await import("@/lib/coupons.server");
  const list = await listCoupons();
  const offer = selectCouponCampaign(list, site);
  if (!offer) return null;
  const remaining = offer.maxRedemptions
    ? Math.max(0, offer.maxRedemptions - (offer.redeemed ?? 0))
    : null;
  if (remaining === 0) return null;
  return {
    code: offer.code,
    percent: offer.percent,
    trialDays: offer.trialDays ?? 0,
    remaining,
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

/** Statistik per kupong: visningar och klick på popupen (page_events). */
export const adminCouponStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdminUser } = await import("@/lib/coupons-admin.server");
    await assertAdminUser(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await (supabaseAdmin as any)
      .from("page_events")
      .select("event_name, target")
      .in("event_name", ["coupon_notice_shown", "coupon_notice_cta"]);
    const map = new Map<string, { code: string; shown: number; cta: number }>();
    for (const row of data ?? []) {
      const code = String(row.target ?? "").toUpperCase();
      if (!code) continue;
      const entry = map.get(code) ?? { code, shown: 0, cta: 0 };
      if (row.event_name === "coupon_notice_shown") entry.shown += 1;
      if (row.event_name === "coupon_notice_cta") entry.cta += 1;
      map.set(code, entry);
    }
    return [...map.values()];
  });

export const adminSaveCoupons = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { list: CouponCampaign[] }) => ({
    list: Array.isArray(d?.list) ? d.list.slice(0, 50) : [],
  }))
  .handler(async ({ data, context }) => {
    const { assertAdminUser } = await import("@/lib/coupons-admin.server");
    await assertAdminUser(context.supabase, context.userId);
    const { saveCoupons } = await import("@/lib/coupons.server");
    return saveCoupons(data.list, context.userId);
  });
