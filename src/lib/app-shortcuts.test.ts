import { describe, expect, it } from "vitest";
import { isShortcut, resolveShortcut } from "./app-shortcuts";
import { forSite, safeNotificationUrl, unreadCount, type UserNotification } from "./user-notifications";
import { HAPTIC_PATTERN } from "./haptics";

const ID = "1b2c3d4e-0000-4000-8000-000000000001";

describe("genvägar på appikonen", () => {
  it("öppnar senaste incheckningssidan, annars en förklaring", () => {
    expect(resolveShortcut("stampla", { token: "abcDEF123_-x", projectId: null })).toEqual({ kind: "checkin", token: "abcDEF123_-x" });
    expect(resolveShortcut("stampla", { token: null, projectId: ID }).kind).toBe("none");
    expect(resolveShortcut("stampla", { token: "../admin", projectId: null }).kind).toBe("none");
  });
  it("visar QR-koden och egenkontrollen för senast öppnade projekt", () => {
    expect(resolveShortcut("qr", { token: null, projectId: ID })).toEqual({ kind: "project", id: ID, page: "print" });
    expect(resolveShortcut("qr", { token: "abcDEF123_-x", projectId: null }).kind).toBe("none");
    expect(resolveShortcut("egenkontroll", { token: "abcDEF123_-x", projectId: ID })).toEqual({ kind: "project", id: ID, page: "egenkontroll" });
    expect(resolveShortcut("egenkontroll", { token: "abcDEF123_-x", projectId: null })).toEqual({ kind: "checkin", token: "abcDEF123_-x" });
    expect(isShortcut("qr")).toBe(true);
    expect(isShortcut("admin")).toBe(false);
  });
});

describe("notiser vid klockan", () => {
  const n = (over: Partial<UserNotification>): UserNotification => ({ id: "1", kind: "schema", title: "t", body: "", url: "/mina-pass", created_at: "2026-12-03T10:00:00Z", read_at: null, site_brand: null, ...over });
  it("visar aldrig en annan sajts notiser", () => {
    const rows = [n({ id: "a", site_brand: "byggliggaren" }), n({ id: "b", site_brand: "personalloggen" }), n({ id: "c" })];
    expect(forSite(rows, "byggliggaren").map((r) => r.id)).toEqual(["a", "c"]);
    expect(forSite(rows, "personalloggen").map((r) => r.id)).toEqual(["b", "c"]);
  });
  it("räknar olästa och öppnar bara adresser inom appen", () => {
    expect(unreadCount([n({}), n({ read_at: "2026-12-03T11:00:00Z" })])).toBe(1);
    expect(safeNotificationUrl(`/projects/${ID}/live`)).toBe(`/projects/${ID}/live`);
    expect(safeNotificationUrl("https://evil.se")).toBe("/projekt");
    expect(safeNotificationUrl("//evil.se")).toBe("/projekt");
    expect(safeNotificationUrl("javascript:alert(1)")).toBe("/projekt");
  });
});

describe("vibration vid stämpling", () => {
  it("skiljer in från ut: en puls in, två ut", () => {
    expect(HAPTIC_PATTERN.in).toHaveLength(1);
    expect(HAPTIC_PATTERN.out).toHaveLength(3);
  });
});
