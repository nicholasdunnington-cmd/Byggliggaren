import { describe, expect, it } from "vitest";
import { countBySeverity, siteVerdict } from "./brand-risk-summary";

describe("varumärkesrisk per sajt", () => {
  it("räknar röda, gula och gröna punkter", () => {
    expect(countBySeverity([{ severity: "red" }, { severity: "green" }, { severity: "green" }, { severity: "yellow" }])).toEqual({ red: 1, yellow: 1, green: 2 });
  });
  it("är utanför gränserna så fort en röd punkt finns", () => {
    expect(siteVerdict({ red: 1, yellow: 0, green: 40 })).toEqual({ severity: "red", label: "Utanför gränserna" });
  });
  it("är inom gränserna utan röda och gula punkter", () => {
    expect(siteVerdict({ red: 0, yellow: 0, green: 12 }).label).toBe("Inom gränserna");
    expect(siteVerdict({ red: 0, yellow: 3, green: 12 }).label).toBe("Bör granskas");
  });
});
