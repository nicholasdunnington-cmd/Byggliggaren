import { describe, expect, it } from "vitest";
import { aeToRow, formatOrgNr } from "./scb-restaurants";

describe("SCB restaurant mapping", () => {
  it("skips workplaces that are no longer active", () => {
    expect(aeToRow({ cfarNr: 1, aeStat: "9" }, new Map())).toBeNull();
  });
  it("flags SCB opt-out code 2 as reklamspärr", () => {
    const r = aeToRow({ cfarNr: 1, aeStat: "1", reklamSparrTyp: 2, peOrgNr: "165566778899" }, new Map([["165566778899", "Bella AB"]]));
    expect(r?.ad_blocked).toBe(true);
    expect(r?.company_name).toBe("Bella AB");
  });
  it("formats org.nr", () => expect(formatOrgNr("165566778899")).toBe("556677-8899"));
});
