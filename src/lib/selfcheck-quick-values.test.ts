import { describe, expect, it } from "vitest";
import { quickTemperatures } from "./selfcheck-quick-values";
import { buildEntries, dayStatus, latestLog, type SelfcheckLog, type SelfcheckPoint } from "./selfcheck";

const kyl: SelfcheckPoint = { id: "kyl2", name: "Kyl 2", kind: "temp", min_temp: null, max_temp: 8, frequency: "daily", help_key: "kyl", sort: 1, archived_at: null, created_at: "2026-11-01T00:00:00Z" };
describe("snabbval med bibehållen flexibilitet", () => {
  it("ger kyl +3/+4/+5 och frys −18/−20/−22", () => {
    expect(quickTemperatures(kyl)).toEqual([3, 4, 5]);
    expect(quickTemperatures({ ...kyl, max_temp: -18 })).toEqual([-18, -20, -22]);
  });
  it("anpassar extra kyl till kundens egen gräns +4", () => {
    expect(quickTemperatures({ ...kyl, max_temp: 4 })).toEqual([1, 2, 3]);
    expect(quickTemperatures({ ...kyl, min_temp: 2, max_temp: 4 })).toEqual([2, 3]);
  });
  it("väljer inga mätvärden automatiskt och lämnar manuell decimalinmatning fri", () => {
    expect(buildEntries([kyl], {}).entries).toEqual([]);
    expect(buildEntries([kyl], { kyl2: { value: "3,7" } }).entries[0]?.value).toBe(3.7);
    expect(buildEntries([kyl], { kyl2: { value: "9" } }).error).not.toBeNull();
  });
  it("extra kylar räknas separat och får kontrolleras när som helst samma dag", () => {
    const logs: SelfcheckLog[] = [{ id: "log", point_id: "kyl2", log_date: "2026-11-29", value: 4, ok: true, limit_min: null, limit_max: 8, action: null, note: null, signed_by_name: "Test", signed_at: "2026-11-29T22:44:00Z" }];
    expect(latestLog(kyl, logs, "2026-11-29")?.value).toBe(4);
    expect(dayStatus([kyl, { ...kyl, id: "kyl3" }], logs, "2026-11-29")).toMatchObject({ done: 1, total: 2, status: "partial" });
  });
  it("ger inga förslag till rutiner eller punkter utan temperaturgräns", () => {
    expect(quickTemperatures({ ...kyl, kind: "check" })).toEqual([]);
    expect(quickTemperatures({ ...kyl, max_temp: null })).toEqual([]);
  });
});