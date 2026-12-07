import { describe, expect, it } from "vitest";
import { controlPinFromSample, validControlPin } from "./control-pin";

describe("temporary control visit PIN", () => {
  it("requires exactly four digits, including leading zeroes", () => {
    expect(validControlPin("0025")).toBe(true);
    expect(validControlPin("025")).toBe(false);
    expect(validControlPin("00250")).toBe(false);
    expect(validControlPin("abcd")).toBe(false);
  });
  it("generates four-digit codes without accepting biased samples", () => {
    expect(controlPinFromSample(0)).toBe("0000");
    expect(controlPinFromSample(59999)).toBe("9999");
    expect(controlPinFromSample(60000)).toBeNull();
    expect(controlPinFromSample(-1)).toBeNull();
  });
});