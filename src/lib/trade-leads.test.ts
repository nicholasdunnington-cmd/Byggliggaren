import { test } from "node:test";
import assert from "node:assert/strict";
import { isTradeCompanySizeAllowed, tradeEmail, tradeLandingUrl } from "./trade-leads";

test("mejlet anger 299 kr exkl. moms och erbjuder ingen gratis månad", () => {
  const m = tradeEmail({ name: "Takab AB", sni: "43412" });
  assert.match(m.body, /299 kr\/mån exkl\. moms/);
  for (const sni of ["43412", "43910", "43120", "43210", null]) {
    assert.doesNotMatch(tradeEmail({ name: "Bygg AB", sni }).body, /kostnadsfri|gratis|första månaden|provperiod/i);
  }
});

test("mejlet nämner aldrig ID06 eller Skatteverket-godkännande", () => {
  for (const sni of ["43412", "43910", "43120", "43210", null]) {
    const m = tradeEmail({ name: "Bygg AB", sni });
    assert.doesNotMatch(m.subject + m.body, /ID06|godkänd av Skatteverket/i);
  }
});

test("mejlet länkar till rätt branschsida", () => {
  assert.equal(tradeLandingUrl("43412"), "https://byggliggaren.com/personalliggare-taklaggare");
  assert.equal(tradeLandingUrl("43910"), "https://byggliggaren.com/personalliggare-fasad");
  assert.equal(tradeLandingUrl("43120"), "https://byggliggaren.com/personalliggare-markarbeten");
  assert.ok(tradeEmail({ name: "X AB", sni: "43910" }).body.includes("https://byggliggaren.com/personalliggare-fasad"));
});

test("urvalet tar bara bolag med 1–49 anställda", () => {
  assert.equal(isTradeCompanySizeAllowed(1), false); // 0 anställda
  assert.equal(isTradeCompanySizeAllowed(2), true); // 1–4
  assert.equal(isTradeCompanySizeAllowed(5), true); // 20–49
  assert.equal(isTradeCompanySizeAllowed(6), false); // 50–99
  assert.equal(isTradeCompanySizeAllowed(null), false);
});

test("byggmejlen lyfter Entreprenaddagbok som valfritt tillägg för 229 kr och skriver aldrig byggdagbok", async () => {
  const { tenderEmail, tenderFollowupEmail } = await import("./tender-awards");
  const { permitEmail } = await import("./permit-leads");
  const { pmPartnerEmail } = await import("./pm-leads");
  const mails = [
    tradeEmail({ name: "Takab AB", sni: "43412" }),
    tenderEmail({ title: "Ny förskola", name: "Bygg AB" }),
    permitEmail({ fastighet: "KÅBO 95:1", kommun: "Uppsala", title: "Bygglov för nybyggnad av flerbostadshus", owner_name: "FASTIGHETS AB KÅBO", invite_token: null }),
    pmPartnerEmail({ name: "Anna Berg", role: "ka" }),
  ];
  for (const m of mails) {
    assert.match(m.body, /valfritt tillägg finns Arbetsmiljö & Entreprenaddagbok för 229 kr\/mån exkl\. moms/);
    assert.doesNotMatch(m.subject + m.body, /byggdagbok|provperiod|gratis/i);
  }
  const f = tenderFollowupEmail({ title: "Ny förskola", name: "Bygg AB" }, "den 1 december");
  assert.match(f.body, /valfritt tillägg.*entreprenaddagbok/);
  assert.doesNotMatch(f.body, /byggdagbok/i);
});
