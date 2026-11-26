import { describe, expect, it } from "vitest";
import { nextHidden } from "./use-hide-on-scroll";

describe("top bar on scroll", () => {
  it("hides when scrolling down the page", () => {
    expect(nextHidden(false, 400, 700)).toBe(true);
  });
  it("returns on the first scroll up", () => {
    expect(nextHidden(true, 1200, 1080)).toBe(false);
  });
  it("always shows at the top of the page", () => {
    expect(nextHidden(true, 60, 70)).toBe(false);
  });
});
