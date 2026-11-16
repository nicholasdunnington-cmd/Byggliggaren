import { test } from "node:test";
import assert from "node:assert/strict";
import { sortNewestWorkshops, workshopStartUrl, workshopWelcomeEmail } from "./scb-workshops";

const T = "0123456789abcdef0123456789abcdef";
test("startlänken går till Byggliggaren med token", () => {
  assert.equal(workshopStartUrl(T), `https://byggliggaren.com/verkstad-start?t=${T}`);
});
test("nyaste startdatum först", () => {
  const r = sortNewestWorkshops([{ cfar_nr: 1, start_date: "2026-01-01" }, { cfar_nr: 2, start_date: "2026-10-01" }]);
  assert.equal(r[0].cfar_nr, 2);
});
test("mejlet anger 299 kr och första månaden gratis", () => {
  const m = workshopWelcomeEmail({ name: "Bilfix", company_name: null, city: "BORÅS", invite_token: T });
  assert.match(m.body, /299 kr\/mån exkl\. moms/);
  assert.match(m.body, /kostnadsfritt första månaden/);
  assert.doesNotMatch(m.body, /godkänd av Skatteverket|ID06/i);
});
