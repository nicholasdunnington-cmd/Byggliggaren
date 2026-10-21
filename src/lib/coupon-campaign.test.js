import { describe, expect, it } from "bun:test";
import { campaignSites, couponCampaignSite, selectCouponCampaign } from "./coupon-campaign";

describe("Kupongkampanjer per sajt", () => {
  const sites = ["byggliggaren", "pizza", "personalloggen"];
  const spara = { code: "SPARA20", percent: 20, enabled: true, sites };
  it("SPARA20 visas på Byggliggaren", () => {
    expect(selectCouponCampaign([spara], "byggliggaren")?.code).toBe("SPARA20");
  });
  it("SPARA20 visas aldrig på Pizzaregistret", () => {
    expect(selectCouponCampaign([spara], "pizza")).toBeNull();
  });
  it("SPARA20 visas aldrig på Restaurangboken", () => {
    expect(selectCouponCampaign([spara], "personalloggen")).toBeNull();
  });
  it("administratören kan välja en eller flera sajter för andra kampanjer", () => {
    const campaign = { code: "SOMMAR", percent: 10, enabled: true, sites: ["pizza", "personalloggen"] };
    expect(selectCouponCampaign([campaign], "pizza")?.code).toBe("SOMMAR");
    expect(selectCouponCampaign([campaign], "personalloggen")?.code).toBe("SOMMAR");
    expect(selectCouponCampaign([campaign], "byggliggaren")).toBeNull();
  });
  it("inga valda sajter döljer kampanjen överallt", () => {
    expect(campaignSites({ code: "SOMMAR", sites: [] })).toEqual([]);
  });
  it("äldre kampanjer utan sajtval begränsas till Byggliggaren", () => {
    expect(campaignSites({ code: " spara20 " })).toEqual(["byggliggaren"]);
  });
  it("inaktiv eller förbrukad kampanj blockerar inte nästa kampanj", () => {
    expect(selectCouponCampaign([
      { ...spara, maxRedemptions: 1, redeemed: 1 },
      { ...spara, code: "INAKTIV", enabled: false },
      { ...spara, code: "NÄSTA" },
    ], "byggliggaren")?.code).toBe("NÄSTA");
  });
  it("produktionens domän styr sajt även med ett annat sajtval från webbläsaren", () => {
    expect(couponCampaignSite("restaurangboken.se", "byggliggaren")).toBe("personalloggen");
    expect(couponCampaignSite("www.pizzaregistret.se", "byggliggaren")).toBe("pizza");
    expect(couponCampaignSite("byggliggaren.com", "pizza")).toBe("byggliggaren");
  });
  it("förhandsvisning stöder isolerade sajtval", () => {
    expect(couponCampaignSite("localhost:8080", "pizza")).toBe("pizza");
  });
});