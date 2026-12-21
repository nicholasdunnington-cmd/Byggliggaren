import { describe, expect, it } from "vitest";
import { isEntreprenadkollLegalHost } from "./entreprenadkoll-host";

describe("Entreprenadkoll legal pages remain brand-isolated", () => {
  it("selects Entreprenadkoll on its own hosts without a preview parameter", () => {
    expect(isEntreprenadkollLegalHost("entreprenadkoll.se")).toBe(true);
    expect(isEntreprenadkollLegalHost("www.entreprenadkoll.se:443")).toBe(true);
  });
  it("allows explicit legal-page previews only on local and ID preview hosts", () => {
    expect(isEntreprenadkollLegalHost("localhost:8080", "entreprenadkoll")).toBe(true);
    expect(isEntreprenadkollLegalHost("id-preview--example.lovable.app", "entreprenadkoll")).toBe(true);
    expect(isEntreprenadkollLegalHost("localhost:8080")).toBe(false);
  });
  it("does not replace any other production brand's legal pages", () => {
    for (const host of ["byggliggaren.com", "restaurangboken.se", "pizzaregistret.se", "valverick.lovable.app", "entreprenadkoll.se.other.com"]) {
      expect(isEntreprenadkollLegalHost(host, "entreprenadkoll")).toBe(false);
    }
  });
});