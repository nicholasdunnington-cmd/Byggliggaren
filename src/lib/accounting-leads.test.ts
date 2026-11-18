import { test } from "node:test";
import assert from "node:assert/strict";
import { accountingEmail, isAccountingCompanySizeAllowed } from "./accounting-leads";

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
