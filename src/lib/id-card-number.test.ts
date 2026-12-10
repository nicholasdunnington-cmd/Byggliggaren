import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cardNumberMissing, cleanCardNumber, requiresCardNumber, showsCardNumberField } from "./id-card-number";

describe("frivilligt kortnummer på person", () => {
  it("sparas utan extra mellanslag", () => assert.equal(cleanCardNumber("  12 34   56  "), "12 34 56"));
  it("tomt fält förblir tomt", () => assert.equal(cleanCardNumber(undefined), ""));
  it("begränsas till 40 tecken", () => assert.equal(cleanCardNumber("9".repeat(50)).length, 40));
  it("visas bara på Byggliggarens byggprojekt", () => {
    assert.equal(showsCardNumberField("byggliggaren", "bygg"), true);
    assert.equal(showsCardNumberField("pizza", "bygg"), false);
    assert.equal(showsCardNumberField("personalloggen", "bygg"), false);
    assert.equal(showsCardNumberField("byggliggaren", "restaurang"), false);
  });
});

describe("krav på kortnummer per projekt", () => {
  const project = { site_brand: "byggliggaren", industry: "bygg", card_number_required: true };
  it("krävs inte som standard", () => {
    assert.equal(requiresCardNumber({ site_brand: "byggliggaren", industry: "bygg" }), false);
    assert.equal(requiresCardNumber({ ...project, card_number_required: false }), false);
  });
  it("krävs när projektet har slagit på kravet", () => assert.equal(requiresCardNumber(project), true));
  it("gäller aldrig restaurang, pizza eller verkstad", () => {
    assert.equal(requiresCardNumber({ ...project, site_brand: "personalloggen" }), false);
    assert.equal(requiresCardNumber({ ...project, site_brand: "pizza" }), false);
    assert.equal(requiresCardNumber({ ...project, industry: "fordonsservice" }), false);
  });
  it("kvalitetskontrollen anmärker bara på tomt kortnummer när kravet är på", () => {
    assert.deepEqual(cardNumberMissing(true, "  "), ["Kortnummer för behörighetskort"]);
    assert.deepEqual(cardNumberMissing(true, "12345"), []);
    assert.deepEqual(cardNumberMissing(false, ""), []);
  });
});
