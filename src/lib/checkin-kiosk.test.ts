import { describe, expect, it } from "vitest";
import { isCheckinKiosk, KIOSK_CONFIRMATION_MS, KIOSK_IDLE_MS } from "./checkin-kiosk";
describe("shared tablet opt-in", () => {
  it("only enables the kiosk for the explicit URL option", () => {
    expect(isCheckinKiosk("1")).toBe(true);
    for (const value of [undefined, null, "0", true, 1, "true"]) expect(isCheckinKiosk(value)).toBe(false);
  });
  it("clears the person after confirmation and inactivity", () => {
    expect(KIOSK_CONFIRMATION_MS).toBe(2500);
    expect(KIOSK_IDLE_MS).toBe(60000);
  });
});
