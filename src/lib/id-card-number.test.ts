import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cleanCardNumber, showsCardNumberField } from "./id-card-number";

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
