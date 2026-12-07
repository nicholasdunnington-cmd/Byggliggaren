import { describe, expect, it } from "vitest";
import { sameWorkerIdentity } from "./app-worksite";
describe("app worksite switching", () => {
  it("requires the same registered identity rather than inferring from name or company", () => {
    expect(sameWorkerIdentity("19900101-1234", "199001011234")).toBe(true);
    expect(sameWorkerIdentity("199001011234", "199001011235")).toBe(false);
    expect(sameWorkerIdentity(null, null)).toBe(false);
    expect(sameWorkerIdentity("Anna", "Anna")).toBe(false);
  });
});