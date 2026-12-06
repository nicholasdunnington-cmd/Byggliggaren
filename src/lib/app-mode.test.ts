import { describe, expect, it } from "vitest";
import { detectAppMode } from "./app-mode";

const browser = { userAgent: "Mozilla/5.0 (iPhone) Safari/604.1", standalone: false, capacitorNative: false, previewOverride: null };

describe("app mode", () => {
  it("treats an ordinary browser as neither installed nor native, so install offers stay visible there", () => {
    expect(detectAppMode(browser)).toEqual({ installed: false, native: false });
  });
  it("hides install offers when saved to the home screen", () => {
    expect(detectAppMode({ ...browser, standalone: true })).toEqual({ installed: true, native: false });
  });
  it("recognises the store app by its bridge or its user agent", () => {
    expect(detectAppMode({ ...browser, capacitorNative: true })).toEqual({ installed: true, native: true });
    expect(detectAppMode({ ...browser, userAgent: `${browser.userAgent} ByggliggarenApp/1` })).toEqual({ installed: true, native: true });
  });
});
