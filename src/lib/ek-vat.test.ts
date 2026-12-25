import { describe, expect, it } from "vitest";
import { ekRegisteredVat, ekNormalizeVat, ekValidVat } from "./ek-vat";

describe("Momsnummer i Entreprenadkoll", () => {
  it("fyller endast momsregistrerade bolag", () => {
    expect(ekRegisteredVat("556016-0680", "Registrerad")).toBe("SE556016068001");
  });
  it("lämnar avregistrerade och okända tomma", () => {
    for (const status of ["Avregistrerad", "Aldrig registrerad", null]) expect(ekRegisteredVat("556016-0680", status)).toBe("");
  });
  it("härleder aldrig från personnummer", () => {
    expect(ekRegisteredVat("19900101-0017", "Registrerad")).toBe("");
  });
  it("tillåter frivilligt manuellt nummer och normaliserar", () => {
    expect(ekNormalizeVat("se 5560160680 01")).toBe("SE556016068001");
    expect(ekValidVat("")).toBe(true);
    expect(ekValidVat("SE556016068001")).toBe(true);
    expect(ekValidVat("SE556016068002")).toBe(false);
  });
});