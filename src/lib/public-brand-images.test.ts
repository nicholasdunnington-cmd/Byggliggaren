import { describe, expect, it } from "vitest";
import { brandImageFacts, brandImageJsonLd, brandImageText, publicInfoBrand, PUBLIC_BRAND_IMAGES } from "./public-brand-images";
import { EK_ROBOTS } from "./entreprenadkoll-seo";

describe("public brand image isolation", () => {
  it("recognizes all Entreprenadkoll public aliases", () => {
    for (const tld of ["se", "eu", "info"]) {
      expect(publicInfoBrand(`entreprenadkoll.${tld}`)).toBe("entreprenadkoll");
      expect(publicInfoBrand(`www.entreprenadkoll.${tld}:443`)).toBe("entreprenadkoll");
    }
  });
  it("never serves another brand's facts on pizza domains", () => {
    for (const host of ["pizzaregistret.se", "pizzeriaregistret.se", "www.pizzeriaregistret.se"]) expect(publicInfoBrand(host)).toBeNull();
  });
  it("keeps construction and restaurant identities separate", () => {
    expect(publicInfoBrand("www.byggliggaren.eu")).toBe("byggliggaren");
    expect(publicInfoBrand("restaurangboken.se")).toBe("personalloggen");
    expect(publicInfoBrand("personalloggen.se")).toBe("personalloggen");
    expect(publicInfoBrand("entreprenadkoll.se.example.org")).toBe("byggliggaren");
  });
  it("uses identical official image sources in facts, AI text and structured data", () => {
    for (const brand of ["byggliggaren", "personalloggen", "entreprenadkoll"] as const) {
      const media = PUBLIC_BRAND_IMAGES[brand];
      expect(brandImageFacts(brand).logo).toBe(media.logo);
      expect(brandImageJsonLd(brand).image).toBe(media.image);
      expect(brandImageText(brand)).toContain(media.logo);
      for (const screen of media.screenshots) {
        expect(screen.url.startsWith(media.origin + "/")).toBe(true);
        expect(brandImageText(brand)).toContain(screen.url);
        expect(brandImageJsonLd(brand).screenshot.map(image => image.contentUrl)).toContain(screen.url);
      }
    }
  });
  it("allows only the public facts exception without opening private Entreprenadkoll API paths", () => {
    expect(EK_ROBOTS).toContain("Allow: /api/public/facts.json");
    expect(EK_ROBOTS).toContain("Disallow: /api/");
    expect(EK_ROBOTS).toContain("Disallow: /a/");
    expect(EK_ROBOTS).toContain("Disallow: /jobb");
  });
});