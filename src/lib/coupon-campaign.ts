import type { SiteBrand } from "./site-brand";

export const CAMPAIGN_SITES: { value: SiteBrand; label: string }[] = [
  { value: "byggliggaren", label: "Byggliggaren" },
  { value: "pizza", label: "Pizzaregistret" },
  { value: "personalloggen", label: "Restaurangboken" },
];

export type CouponCampaign = {
  code: string;
  percent: number;
  enabled: boolean;
  trialDays?: number;
  maxRedemptions?: number;
  redeemed?: number;
  sites?: SiteBrand[];
};

export function campaignSites(coupon: Pick<CouponCampaign, "code" | "sites">): SiteBrand[] {
  const sites = Array.isArray(coupon.sites)
    ? CAMPAIGN_SITES.map((s) => s.value).filter((site) => coupon.sites?.includes(site))
    : ["byggliggaren" as const];
  return coupon.code.trim().toUpperCase() === "SPARA20"
    ? sites.filter((site) => site === "byggliggaren")
    : sites;
}

export function selectCouponCampaign(list: CouponCampaign[], site: SiteBrand) {
  return list.find((coupon) =>
    coupon.enabled && campaignSites(coupon).includes(site) &&
    (coupon.trialDays || coupon.percent > 0) &&
    (!coupon.maxRedemptions || (coupon.redeemed ?? 0) < coupon.maxRedemptions),
  ) ?? null;
}

export function couponCampaignSite(host: string, previewSite?: SiteBrand): SiteBrand {
  const hostname = host.toLowerCase().split(":")[0];
  if (hostname === "localhost" || /^id-preview--.*\.lovable\.app$/.test(hostname)) {
    return previewSite ?? "byggliggaren";
  }
  if (/^(www\.)?(restaurangboken|personalloggen)\.se$/.test(hostname)) return "personalloggen";
  if (/^(www\.)?pizza(ria)?registret\.se$/.test(hostname)) return "pizza";
  return "byggliggaren";
}