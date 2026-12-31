import { describe, expect, it } from "vitest";
import { countBySeverity, siteVerdict, openRiskGroups, riskAcceptanceId } from "./brand-risk-summary";

describe("varumärkesrisk per sajt", () => {
  it("döljer accepterade punkter och tar bort dem ur risksiffrorna", () => {
    const groups = [{ key: "a", severity: "red" as const }, { key: "b", severity: "yellow" as const }];
    const open = openRiskGroups("byggliggaren", groups, [riskAcceptanceId("byggliggaren", "a")]);
    expect(open.map((g) => g.key)).toEqual(["b"]);
    expect(countBySeverity(open)).toEqual({ red: 0, yellow: 1, green: 0 });
  });
  it("behåller beslutet vid ny kontroll men inte för andra sajter eller nya iakttagelser", () => {
    const accepted = [riskAcceptanceId("byggliggaren", "a")];
    expect(openRiskGroups("byggliggaren", [{ key: "a" }, { key: "ny" }], accepted)).toEqual([{ key: "ny" }]);
    expect(openRiskGroups("restaurangboken", [{ key: "a" }], accepted)).toEqual([{ key: "a" }]);
    expect(openRiskGroups("byggliggaren", [{ key: "a" }], [])).toEqual([{ key: "a" }]);
  });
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
