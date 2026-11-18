import { test } from "node:test";
import assert from "node:assert/strict";
import { hasWorkshopFreeMonth, workshopTrialEnd } from "./workshop-free-month";

test("verkstäder på Byggliggaren får gratis första månad", () => {
  assert.equal(hasWorkshopFreeMonth({ site_brand: "byggliggaren", industry: "fordonsservice" }), true);
});

test("byggprojekt får ingen gratis månad", () => {
  assert.equal(hasWorkshopFreeMonth({ site_brand: "byggliggaren", industry: "bygg" }), false);
  assert.equal(hasWorkshopFreeMonth({ site_brand: "byggliggaren", industry: null }), false);
});

test("andra varumärken styrs inte av verkstadsregeln", () => {
  assert.equal(hasWorkshopFreeMonth({ site_brand: "pizza", industry: "fordonsservice" }), false);
  assert.equal(hasWorkshopFreeMonth({ site_brand: "personalloggen", industry: "fordonsservice" }), false);
});

test("gratisperioden är 30 dagar från aktivering eller senare startdatum", () => {
  const now = 1_800_000_000;
  assert.equal(workshopTrialEnd(now, null), now + 30 * 86400);
  assert.equal(workshopTrialEnd(now, now - 86400), now + 30 * 86400);
  assert.equal(workshopTrialEnd(now, now + 5 * 86400), now + 35 * 86400);
});
