import { describe, it, expect } from "bun:test";
import { DEFAULT_OB, splitInterval, findDeviations, buildPayroll, pairCheckIns } from "./restaurant-ob";
const at = (s: string) => Date.parse(s);
describe("OB", () => {
  it("tisdag 17–23:30 ger 3 h ordinarie och 3,5 h OB vardag", () => {
    expect(splitInterval(at("2026-11-10T16:00:00Z"), at("2026-11-10T22:30:00Z"), DEFAULT_OB)).toEqual({ ordinary: 3, weekday: 3.5, weekend: 0, total: 6.5 });
  });
  it("lördag dagtid är helg-OB", () => {
    expect(splitInterval(at("2026-11-14T09:00:00Z"), at("2026-11-14T13:00:00Z"), DEFAULT_OB).weekend).toBe(4);
  });
  it("fredag 18–22 ger 2 h ordinarie och 2 h helg-OB", () => {
    const r = splitInterval(at("2026-11-13T17:00:00Z"), at("2026-11-13T21:00:00Z"), DEFAULT_OB);
    expect([r.ordinary, r.weekend]).toEqual([2, 2]);
  });
});
describe("avvikelser och löneunderlag", () => {
  const iv = pairCheckIns([{ employee_id: "a", type: "in", ts: "2026-11-10T15:00:00Z" }, { employee_id: "a", type: "out", ts: "2026-11-10T22:45:00Z" }]);
  it("flaggar sen utstämpling över 15 min", () => {
    const d = findDeviations([{ employee_id: "a", shift_date: "2026-11-10", start_time: "16:00:00", end_time: "23:00:00" }], iv);
    expect(d.map((x) => [x.kind, x.minutes])).toEqual([["late", 45]]);
  });
  it("flaggar schemalagt pass utan stämpling och oplanerat pass", () => {
    const d = findDeviations([{ employee_id: "b", shift_date: "2026-11-11", start_time: "10:00", end_time: "14:00" }], iv);
    expect(d.map((x) => x.kind).sort()).toEqual(["missing", "unplanned"]);
  });
  it("pass på minst 4 h ger en personalmåltid", () => {
    expect(buildPayroll(iv, new Map([["a", { name: "A", personal_number: "" }]]), DEFAULT_OB)[0].meals).toBe(1);
  });
});
