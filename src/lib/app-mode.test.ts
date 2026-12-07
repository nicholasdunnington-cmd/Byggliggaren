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

import { applyNativeAppChrome, APP_ADDON_WEB_TEXT, APP_NOT_ACTIVATED_TEXT, APP_WEB_MANAGED_TEXT } from "./app-mode";

describe("appskalets anpassningar", () => {
  function fakeDoc() {
    const classes = new Set<string>();
    let content = "width=device-width, initial-scale=1";
    const meta = { getAttribute: () => content, setAttribute: (_: string, v: string) => { content = v; } };
    const doc = { documentElement: { classList: { add: (c: string) => classes.add(c) } }, querySelector: () => meta } as unknown as Document;
    return { doc, classes, viewport: () => content };
  }
  it("lämnar vanliga webben orörd", () => {
    const f = fakeDoc();
    applyNativeAppChrome(f.doc, false);
    expect(f.classes.size).toBe(0);
    expect(f.viewport()).toBe("width=device-width, initial-scale=1");
  });
  it("ger appskalet plats för statusraden", () => {
    const f = fakeDoc();
    applyNativeAppChrome(f.doc, true);
    applyNativeAppChrome(f.doc, true);
    expect(f.classes.has("app-native")).toBe(true);
    expect(f.viewport()).toBe("width=device-width, initial-scale=1, viewport-fit=cover");
  });
  it("appens text om aktivering nämner varken pris eller köp", () => {
    expect(APP_WEB_MANAGED_TEXT).not.toMatch(/\d|kr|köp|betal/i);
    expect(APP_NOT_ACTIVATED_TEXT).toContain("byggliggaren.com");
    expect(APP_NOT_ACTIVATED_TEXT).not.toMatch(/\d|kr\b|köp|betal|pris/i);
    expect(APP_ADDON_WEB_TEXT).toContain("byggliggaren.com");
    expect(APP_ADDON_WEB_TEXT).not.toMatch(/\d|kr\b|köp|betal|pris/i);
  });
});
