import { test } from "node:test";
import assert from "node:assert/strict";
import { addonFirstChargeDate, addonStatusLabel, ADDON_TRIAL_DAYS } from "./addon-trial";

test("provperioden för tillägget är 14 dagar", () => {
  assert.equal(ADDON_TRIAL_DAYS, 14);
  const start = new Date("2026-11-11T07:00:00Z");
  assert.equal(addonFirstChargeDate(start).toISOString(), "2026-11-25T07:00:00.000Z");
});

test("provperiod visas som gratis provperiod, uppsagt vinner", () => {
  assert.equal(addonStatusLabel("trialing", false), "gratis provperiod");
  assert.equal(addonStatusLabel("trialing", true), "uppsagt");
});
