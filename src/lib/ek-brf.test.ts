import { describe, expect, it } from "vitest";
import { brfDisplayName, brfSearchNames, ekBrfSuggestions, looksLikeOrgNr } from "./ek-brf";

/** Ten digits with a valid check digit, as the register's own numbers have. */
const org = (nine: string) => {
  const sum = [...nine].reduce((total, char, index) => { const n = Number(char) * (index % 2 === 0 ? 2 : 1); return total + (n > 9 ? n - 9 : n); }, 0);
  return nine + String((10 - (sum % 10)) % 10);
};
const dashed = (ten: string) => `${ten.slice(0, 6)}-${ten.slice(6)}`;
const row = (namn: string, orgNr: string, postOrt: string, jurform = "53") => ({ namn, orgNr, jurform, postAdress: { postOrt } });

describe("Entreprenadkolls föreningssökning", () => {
  it("söker på föreningens eget namn bakom registrets vanliga inledningar", () => {
    expect(brfSearchNames("Valfisken")).toEqual(["Bostadsrättsföreningen Valfisken", "HSB Bostadsrättsförening Valfisken", "Riksbyggen Bostadsrättsförening Valfisken", "Brf Valfisken", "Bostadsrättsförening Valfisken"]);
    expect(brfSearchNames("brf  Valfisken 2")[0]).toBe("Bostadsrättsföreningen Valfisken 2");
    expect(brfSearchNames("HSB Bostadsrättsförening Kastanjen")[1]).toBe("HSB Bostadsrättsförening Kastanjen");
    expect(brfSearchNames("Brf")).toEqual([]);
    expect(brfSearchNames("Brf V")).toEqual([]);
  });
  it("visar ett kort läsbart namn", () => {
    expect(brfDisplayName("BOSTADSRÄTTSFÖRENINGEN VALFISKEN 2")).toBe("Brf Valfisken 2");
    expect(brfDisplayName("HSB BOSTADSRÄTTSFÖRENING KASTANJEN I STOCKHOLM")).toBe("HSB Brf Kastanjen i Stockholm");
    expect(brfDisplayName("Brf Ängen")).toBe("Brf Ängen");
  });
  it("tar bara bostadsrättsföreningar, utan dubbletter, och jobbets ort först", () => {
    const hits = ekBrfSuggestions([
      { jes: [row("BOSTADSRÄTTSFÖRENINGEN VALFISKEN 3", org("716419123"), "SUNDSVALL"), row("Valfisken Film AB", org("559620123"), "BANDHAGEN", "49"), row("BOSTADSRÄTTSFÖRENINGEN VALFISKEN 24", org("769600123"), "SOLNA")] },
      { jes: [row("BOSTADSRÄTTSFÖRENINGEN VALFISKEN 24", org("769600123"), "SOLNA")] }, {}, null,
    ], "Storgatan 1, Solna");
    expect(hits).toEqual([
      { name: "Brf Valfisken 24", city: "Solna", orgNr: dashed(org("769600123")) },
      { name: "Brf Valfisken 3", city: "Sundsvall", orgNr: dashed(org("716419123")) },
    ]);
  });
  it("visar aldrig fler än sex förslag", () => {
    const jes = Array.from({ length: 20 }, (_, i) => row(`Brf Test ${i}`, org(`7696${String(10000 + i)}`), "UMEÅ"));
    expect(ekBrfSuggestions([{ jes }])).toHaveLength(6);
  });
  it("skiljer på inskrivet nummer och namn", () => {
    expect(looksLikeOrgNr("769600-1234")).toBe(true);
    expect(looksLikeOrgNr("7696")).toBe(true);
    expect(looksLikeOrgNr("Valfisken 2")).toBe(false);
    expect(looksLikeOrgNr("")).toBe(false);
  });
});
