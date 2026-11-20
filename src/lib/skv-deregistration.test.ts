import { it } from "node:test";
import assert from "node:assert/strict";
import { needsSkvDeregistration, showDeregistrationReminder } from "./skv-deregistration";

it("byggprojekt ska avanmälas", () => assert.equal(needsSkvDeregistration({ site_brand: "byggliggaren", industry: "bygg" }), true));
it("verkstad ska inte avanmälas", () => assert.equal(needsSkvDeregistration({ site_brand: "byggliggaren", industry: "fordonsservice" }), false));
it("restaurang och pizzeria ska inte avanmälas", () => {
  assert.equal(needsSkvDeregistration({ site_brand: "personalloggen", industry: "restaurang" }), false);
  assert.equal(needsSkvDeregistration({ site_brand: "pizza", industry: "restaurang" }), false);
});
it("påminnelsen visas från slutdatum, inte före", () => {
  const p = { site_brand: "byggliggaren", industry: "bygg", end_date: "2026-11-20" };
  assert.equal(showDeregistrationReminder(p, "2026-11-19"), false);
  assert.equal(showDeregistrationReminder(p, "2026-11-20"), true);
  assert.equal(showDeregistrationReminder({ ...p, end_date: null }, "2026-12-01"), false);
});
