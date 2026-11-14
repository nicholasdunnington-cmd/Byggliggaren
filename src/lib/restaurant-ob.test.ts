import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_OB, splitInterval, findDeviations, buildPayroll, pairCheckIns } from "./restaurant-ob";
const at = (s: string) => Date.parse(s);
describe("OB", () => {
  it("tisdag 17–23:30 ger 3 h ordinarie och 3,5 h OB vardag", () => {
    assert.deepEqual(splitInterval(at("2026-11-10T16:00:00Z"), at("2026-11-10T22:30:00Z"), DEFAULT_OB), { ordinary: 3, weekday: 3.5, weekend: 0, total: 6.5 });
  });
  it("lördag dagtid är helg-OB", () => {
    assert.equal(splitInterval(at("2026-11-14T09:00:00Z"), at("2026-11-14T13:00:00Z"), DEFAULT_OB).weekend, 4);
  });
  it("fredag 18–22 ger 2 h ordinarie och 2 h helg-OB", () => {
    const r = splitInterval(at("2026-11-13T17:00:00Z"), at("2026-11-13T21:00:00Z"), DEFAULT_OB);
    assert.deepEqual([r.ordinary, r.weekend], [2, 2]);
  });
});
describe("avvikelser och löneunderlag", () => {
  const iv = pairCheckIns([{ employee_id: "a", type: "in", ts: "2026-11-10T15:00:00Z" }, { employee_id: "a", type: "out", ts: "2026-11-10T22:45:00Z" }]);
  it("flaggar sen utstämpling över 15 min", () => {
    const d = findDeviations([{ employee_id: "a", shift_date: "2026-11-10", start_time: "16:00:00", end_time: "23:00:00" }], iv);
    assert.deepEqual(d.map((x) => [x.kind, x.minutes]), [["late", 45]]);
  });
  it("flaggar schemalagt pass utan stämpling och oplanerat pass", () => {
    const d = findDeviations([{ employee_id: "b", shift_date: "2026-11-11", start_time: "10:00", end_time: "14:00" }], iv);
    assert.deepEqual(d.map((x) => x.kind).sort(), ["missing", "unplanned"]);
  });
  it("pass på minst 4 h ger en personalmåltid", () => {
    assert.equal(buildPayroll(iv, new Map([["a", { name: "A", personal_number: "" }]]), DEFAULT_OB)[0].meals, 1);
  });
});
