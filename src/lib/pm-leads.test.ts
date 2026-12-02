import { test } from "node:test";
import assert from "node:assert/strict";
import { isPmCompanySizeAllowed, pmPartnerEmail } from "./pm-leads";

test("partner email states Byggliggaren price and never claims Skatteverket approval", () => {
  const m = pmPartnerEmail({ name: "Anna Berg", role: "ka" });
  assert.ok(m.body.includes("299 kr/mån exkl. moms"));
  assert.doesNotMatch(m.body, /godkänd av Skatteverket/i);
  assert.doesNotMatch(m.body, /ID06/);
  assert.ok(m.body.startsWith("Hej Anna!"));
});

test("partner email never offers a free month to consultants", () => {
  for (const role of ["ka", "konsultbolag", "byggledare"]) {
    const m = pmPartnerEmail({ name: "Bygg AB", role });
    assert.doesNotMatch(m.body, /kostnadsfri|gratis|första månaden|provperiod/i);
  }
});

test("SCB import keeps only companies with at most 100 employees", () => {
  assert.equal(isPmCompanySizeAllowed(1), true); // 0 anställda
  assert.equal(isPmCompanySizeAllowed(6), true); // 50–99
  assert.equal(isPmCompanySizeAllowed(7), false); // 100–199
  assert.equal(isPmCompanySizeAllowed(9), false);
  assert.equal(isPmCompanySizeAllowed(null), false); // storlek okänd kan inte verifieras
});

test("a missing or placeholder name gives a plain greeting, never 'Hej Okänt!'", () => {
  for (const name of ["Okänt", "okänt namn", "Okänd", "", "  ", "-"]) {
    const m = pmPartnerEmail({ name, role: "ka" });
    assert.ok(m.body.startsWith("Hej!\n"), name);
  }
});

test("partner email names the company behind the mailing", () => {
  const m = pmPartnerEmail({ name: "Anna Berg", role: "ka" });
  assert.ok(m.body.includes("Valverick AB · Org.nr 559573-1869 · Stockholm"));
});
