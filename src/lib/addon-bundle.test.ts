import { describe, it, expect } from "vitest";
import { activationPrice, addonShareOfInvoice, canBundleAddon } from "./addon-bundle";

describe("tillägg i samma betalning", () => {
  it("projekt med tillägg kostar 528 kr exkl. moms, 660 kr inkl. moms", () => {
    expect(activationPrice(true).net).toBe(528);
    expect(activationPrice(true).grossOre).toBe(66000);
    expect(activationPrice(false).grossOre).toBe(37375);
  });
  it("erbjuds bara vanliga byggprojekt utan befintligt tillägg", () => {
    expect(canBundleAddon({ site_brand: "byggliggaren", industry: "bygg" })).toBe(true);
    expect(canBundleAddon({ site_brand: "byggliggaren", industry: "fordonsservice" })).toBe(false);
    expect(canBundleAddon({ site_brand: "personalloggen", industry: "bygg" })).toBe(false);
    expect(canBundleAddon({ site_brand: "byggliggaren", industry: "bygg", documents_addon_active: true })).toBe(false);
  });
  it("tillägget blir en egen rad på 286,25 kr av 660 kr", () => {
    const lines = [{ amount: 37375, pricing: { price_details: { price: "price_main" } } }, { amount: 28625, pricing: { price_details: { price: "price_addon" } } }];
    expect(addonShareOfInvoice(lines, 66000, "price_addon", "X")).toBe(28625);
    expect(addonShareOfInvoice([lines[0]!], 37375, "price_addon", "X")).toBe(0);
  });
});
