import { describe, expect, it } from "vitest";
import { isEntreprenadkollHost } from "./entreprenadkoll-host";

describe("Entreprenadkolls separata startsida", () => {
  it("väljer Entreprenadkoll på egen domän och www", () => {
    for (const host of ["entreprenadkoll.se", "www.entreprenadkoll.se", "Entreprenadkoll.se:443", "entreprenadkoll.eu", "www.entreprenadkoll.eu", "entreprenadkoll.info", "www.entreprenadkoll.info"]) {
      expect(isEntreprenadkollHost(host)).toBe(true);
    }
  });
  it("lämnar övriga sajter och förhandsvisningsvärdar oförändrade", () => {
    for (const host of ["byggliggaren.com", "restaurangboken.se", "personalloggen.se", "pizzaregistret.se", "localhost:8080", "id-preview--abc.lovable.app", "entreprenadkoll.se.evil.com", "entreprenadkoll.eu.evil.com", "entreprenadkoll.info.evil.com", null]) {
      expect(isEntreprenadkollHost(host)).toBe(false);
    }
  });
});