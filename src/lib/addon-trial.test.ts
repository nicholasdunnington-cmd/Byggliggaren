import { test } from "node:test";
import assert from "node:assert/strict";
import { addonFirstChargeDate, addonStatusLabel, ADDON_TRIAL_DAYS, showAddonTrialOffer } from "./addon-trial";

test("provperioden för tillägget är 14 dagar", () => {
  assert.equal(ADDON_TRIAL_DAYS, 14);
  const start = new Date("2026-11-11T07:00:00Z");
  assert.equal(addonFirstChargeDate(start).toISOString(), "2026-11-25T07:00:00.000Z");
});

test("provperiod visas som gratis provperiod, uppsagt vinner", () => {
  assert.equal(addonStatusLabel("trialing", false), "gratis provperiod");
  assert.equal(addonStatusLabel("trialing", true), "uppsagt");
});

test("provperioden nämns bara när projektet är aktiverat men tillägget inte är det", () => {
  assert.equal(showAddonTrialOffer({ projectActive: true, addonActive: false }), true);
  assert.equal(showAddonTrialOffer({ projectActive: false, addonActive: false }), false);
  assert.equal(showAddonTrialOffer({ projectActive: true, addonActive: true }), false);
});
