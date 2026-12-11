import { describe, expect, it } from "vitest";
import { checkinBlock, projectCheckinMethod } from "./checkin-method";

describe("incheckningssätt", () => {
  it("är både surfplatta och egen mobil från start, och alltid på övriga sajter", () => {
    expect(projectCheckinMethod({ site_brand: "personalloggen" })).toBe("both");
    expect(projectCheckinMethod({ site_brand: "personalloggen", checkin_method: "okänt" })).toBe("both");
    expect(projectCheckinMethod({ site_brand: "byggliggaren", checkin_method: "kiosk" })).toBe("both");
    expect(projectCheckinMethod({ site_brand: "pizza", checkin_method: "mobile" })).toBe("both");
    expect(projectCheckinMethod(null)).toBe("both");
  });

  it("både och: surfplatta och egen mobil får checka in", () => {
    expect(checkinBlock("both", { kiosk: false, paired: false })).toBeNull();
    expect(checkinBlock("both", { kiosk: true, paired: false })).toBeNull();
    expect(checkinBlock("both", { kiosk: true, paired: true })).toBeNull();
  });

  it("enbart surfplatta: egen mobil stoppas, även med stämpelklockans adress utan nyckel", () => {
    expect(checkinBlock("kiosk", { kiosk: false, paired: false })).toBe("tablet_only");
    expect(checkinBlock("kiosk", { kiosk: true, paired: false })).toBe("tablet_only");
    expect(checkinBlock("kiosk", { kiosk: false, paired: true })).toBe("tablet_only");
    expect(checkinBlock("kiosk", { kiosk: true, paired: true })).toBeNull();
  });

  it("enbart egen mobil: surfplattan stoppas", () => {
    expect(checkinBlock("mobile", { kiosk: false, paired: false })).toBeNull();
    expect(checkinBlock("mobile", { kiosk: true, paired: true })).toBe("phone_only");
  });
});
