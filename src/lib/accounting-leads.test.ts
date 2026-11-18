import { test } from "node:test";
import assert from "node:assert/strict";
import { ACCOUNTING_GOOGLE_BATCH, accountingEmail, accountingGoogleCostCap, isAccountingCompanySizeAllowed, needsAccountingGoogleLookup, pickAccountingEmail } from "./accounting-leads";

test("partnermejlet frågar om behov och erbjuder inget gratis", () => {
  const m = accountingEmail({ name: "Siffror AB" });
  assert.match(m.body, /ser ni ett behov/i);
  assert.doesNotMatch(m.subject + m.body, /kostnadsfri|gratis|första månaden|provperiod|rabatt/i);
});

test("partnermejlet nämner aldrig ID06 eller Skatteverket-godkännande", () => {
  const m = accountingEmail({ name: "Siffror AB" });
  assert.doesNotMatch(m.subject + m.body, /ID06|godkänd av Skatteverket/i);
});

test("urvalet tar bara byråer med 1–99 anställda", () => {
  assert.equal(isAccountingCompanySizeAllowed(1), false);
  assert.equal(isAccountingCompanySizeAllowed(2), true);
  assert.equal(isAccountingCompanySizeAllowed(6), true);
  assert.equal(isAccountingCompanySizeAllowed(7), false);
  assert.equal(isAccountingCompanySizeAllowed(null), false);
});

test("Google-sökningen hoppar över byråer med e-post, e-postspärr eller tidigare sökning", () => {
  const base = { name: "Siffror AB", email: null, email_blocked: false, google_checked_at: null };
  assert.equal(needsAccountingGoogleLookup(base), true);
  assert.equal(needsAccountingGoogleLookup({ ...base, email: "info@siffror.se" }), false);
  assert.equal(needsAccountingGoogleLookup({ ...base, email_blocked: true }), false);
  assert.equal(needsAccountingGoogleLookup({ ...base, google_checked_at: "2026-11-18T20:00:00Z" }), false);
});

test("Google-sökningen har högst 100 byråer och kostar högst 2 USD per körning", () => {
  assert.equal(ACCOUNTING_GOOGLE_BATCH, 100);
  assert.equal(accountingGoogleCostCap(100), 1.2);
  assert.equal(accountingGoogleCostCap(1000), 2);
  assert.equal(accountingGoogleCostCap(5), 0.5);
});

test("Google-träffar väljer byråns allmänna adress före en anställds", () => {
  assert.equal(pickAccountingEmail(["anna.svensson@byra.se", "Info@Byra.se"]), "info@byra.se");
  assert.equal(pickAccountingEmail(["logo@2x.png", "anna@byra.se"]), "anna@byra.se");
  assert.equal(pickAccountingEmail([]), null);
});
