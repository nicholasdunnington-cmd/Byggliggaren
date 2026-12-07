import { describe, expect, it } from "vitest";
import { csvCell } from "./csv-safe";

describe("CSV-celler kan inte köras som formler", () => {
  it("text som börjar med =, +, - eller @ får ett inledande citattecken", () => {
    expect(csvCell("=SUMMA(A1:A9)")).toBe(`"'=SUMMA(A1:A9)"`);
    expect(csvCell("+46701234567")).toBe(`"'+46701234567"`);
    expect(csvCell("-cmd|calc")).toBe(`"'-cmd|calc"`);
    expect(csvCell("@import")).toBe(`"'@import"`);
  });
  it("vanliga namn, tal och negativa tal lämnas orörda", () => {
    expect(csvCell("Anna Berg")).toBe(`"Anna Berg"`);
    expect(csvCell(7.5)).toBe(`"7.5"`);
    expect(csvCell("-2,5")).toBe(`"-2,5"`);
    expect(csvCell(null)).toBe(`""`);
  });
  it("citattecken dubbleras fortfarande", () => {
    expect(csvCell('Bygg "Norr" AB')).toBe(`"Bygg ""Norr"" AB"`);
  });
});
