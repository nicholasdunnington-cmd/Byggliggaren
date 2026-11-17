import { test } from "node:test";
import assert from "node:assert/strict";
import { pmPartnerEmail } from "./pm-leads";

test("partner email states Byggliggaren price and never claims Skatteverket approval", () => {
  const m = pmPartnerEmail({ name: "Anna Berg", role: "ka" });
  assert.ok(m.body.includes("299 kr/mån exkl. moms"));
  assert.doesNotMatch(m.body, /godkänd av Skatteverket/i);
  assert.doesNotMatch(m.body, /ID06/);
  assert.ok(m.body.startsWith("Hej Anna!"));
});
