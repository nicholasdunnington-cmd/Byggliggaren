import { describe, expect, it } from "vitest";
import { controlRateLimited, controlSmsBody, controlSmsHref, controlState, normalizeControlPhone } from "./control-access";

const now = Date.parse("2026-12-06T10:00:00Z");
const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();

describe("control visit access", () => {
  it("stays locked until someone in the project unlocks it", () => {
    expect(controlState({ status: "pending", created_at: at(5), expires_at: null }, now)).toBe("pending");
    expect(controlState({ status: "denied", created_at: at(5), expires_at: null }, now)).toBe("denied");
  });
  it("is open for two hours after unlocking and then closes by itself", () => {
    const expires = new Date(now - 119 * 60_000 + 2 * 3_600_000).toISOString();
    expect(controlState({ status: "approved", created_at: at(130), expires_at: expires }, now)).toBe("approved");
    expect(controlState({ status: "approved", created_at: at(200), expires_at: at(1) }, now)).toBe("expired");
  });
  it("cannot be unlocked from a request older than two hours", () => {
    expect(controlState({ status: "pending", created_at: at(121), expires_at: null }, now)).toBe("expired");
  });
  it("limits how often the sign can be used to ask for access", () => {
    expect(controlRateLimited([at(1), at(2), at(3)], now)).toBe(false);
    expect(controlRateLimited([at(1), at(2), at(3), at(4)], now)).toBe(true);
    expect(controlRateLimited(Array.from({ length: 12 }, (_, i) => at(90 + i * 60)), now)).toBe(true);
  });
  it("stores Swedish mobile numbers in international form and rejects other text", () => {
    expect(normalizeControlPhone("070-123 45 67")).toEqual({ ok: true, value: "+46701234567" });
    expect(normalizeControlPhone("")).toEqual({ ok: true, value: null });
    expect(normalizeControlPhone("ring mig").ok).toBe(false);
  });
  it("prefills the text message with the site and the unlock link, never personal data", () => {
    const body = controlSmsBody({ projectName: "Kv. Eken", address: "Storgatan 4", link: "https://byggliggaren.com/k/abc" });
    expect(body).toContain("Kv. Eken, Storgatan 4");
    expect(body).toContain("https://byggliggaren.com/k/abc");
    expect(controlSmsHref("+46701234567", body).startsWith("sms:+46701234567?&body=Hej!")).toBe(true);
  });
});
