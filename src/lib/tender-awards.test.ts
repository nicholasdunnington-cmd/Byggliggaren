import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cleanTenderTitle, isTenderAllowed, tenderEmail } from "./tender-awards";

describe("tilldelade upphandlingar", () => {
  it("kontrakt över 15 Mkr sorteras bort", () => {
    assert.equal(isTenderAllowed({ value: 15_000_001, texts: ["Skola"] }), false);
    assert.equal(isTenderAllowed({ value: 15_000_000, texts: ["Skola"] }), true);
  });
  it("upphandlingar med ID06-krav sorteras bort", () => {
    assert.equal(isTenderAllowed({ value: 3_000_000, texts: ["Krav på ID06-kort"] }), false);
    assert.equal(isTenderAllowed({ value: 3_000_000, texts: ["krav på id 06"] }), false);
    assert.equal(isTenderAllowed({ value: null, texts: ["Stambyte"] }), true);
  });
  it("titeln blir projektnamnet och mejlet nämner inga gratismånader", () => {
    assert.equal(cleanTenderTitle("Sverige – Reparation och renovering – ROT renoveringar"), "ROT renoveringar");
    assert.ok(!/gratis|kostnadsfri/i.test(tenderEmail({ title: "X", name: "Y AB" }).body));
  });
});
