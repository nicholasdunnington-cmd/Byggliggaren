import { describe, expect, it } from "vitest";
import { rememberedPerson } from "../lib/checkin-personal";

describe("personval per projekt", () => {
  it("behåller en tidigare vald person på samma projekt", () => {
    expect(rememberedPerson("erik", ["erik", "anna"], false)).toBe("erik");
  });
  it("gissar inte personen på ett annat projekt", () => {
    expect(rememberedPerson("erik", ["anna"], false)).toBe("");
  });
  it("förväljer aldrig någon på gemensam surfplatta", () => {
    expect(rememberedPerson("erik", ["erik"], true)).toBe("");
  });
});