import { describe, expect, it } from "vitest";
import { showWebAppStoreNotice } from "./web-app-store-notice";

describe("Butikstips i gamla Byggliggaren-webbappen", () => {
  const saved = { installed: true, native: false };
  it("visas vid inloggning och i projektlistan", () => {
    expect(showWebAppStoreNotice(saved, true, "/login", false)).toBe(true);
    expect(showWebAppStoreNotice(saved, true, "/projekt", false)).toBe(true);
  });
  it("visas inte i vanlig webbläsare eller riktig app", () => {
    expect(showWebAppStoreNotice({ installed: false, native: false }, true, "/login", false)).toBe(false);
    expect(showWebAppStoreNotice({ installed: true, native: true }, true, "/login", false)).toBe(false);
  });
  it("stör inte incheckning, andra sajter eller den som stängt notisen", () => {
    expect(showWebAppStoreNotice(saved, true, "/checkin/test", false)).toBe(false);
    expect(showWebAppStoreNotice(saved, false, "/login", false)).toBe(false);
    expect(showWebAppStoreNotice(saved, true, "/projekt", true)).toBe(false);
  });
});