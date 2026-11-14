import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { aeToRow, formatOrgNr } from "./scb-restaurants";

describe("SCB restaurant mapping", () => {
  it("skips workplaces that are no longer active", () => {
    assert.equal(aeToRow({ cfarNr: 1, aeStat: "9" }, new Map()), null);
  });
  it("flags SCB opt-out code 2 as reklamspärr", () => {
    const r = aeToRow({ cfarNr: 1, aeStat: "1", reklamSparrTyp: 2, peOrgNr: "165566778899" }, new Map([["165566778899", "Bella AB"]]));
    assert.equal(r?.ad_blocked, true);
    assert.equal(r?.company_name, "Bella AB");
  });
  it("formats org.nr", () => assert.equal(formatOrgNr("165566778899"), "556677-8899"));
});
