import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { aggregateByDay, aggregateByHour, toShifts } from "./aggregate-attendance";

const ev = (employee_id: string, type: string, ts: string, company = "A") => ({ employee_id, type, ts, company });

describe("samlad rapport", () => {
  const shifts = toShifts([
    ev("p1", "in", "2026-10-20T06:00:00Z"), ev("p1", "out", "2026-10-20T14:00:00Z"),
    ev("p2", "in", "2026-10-20T13:00:00Z", "B"), ev("p2", "out", "2026-10-20T15:00:00Z", "B"),
  ]);
  it("räknar antal, max samtidigt och timmar utan identitet", () => {
    const [d] = aggregateByDay(shifts, "2026-10-20", "2026-10-20");
    assert.equal(d.persons, 2);
    assert.equal(d.peak, 2);
    assert.equal(d.hours, 10);
    assert.deepEqual(d.byCompany, { A: 1, B: 1 });
    assert.equal(JSON.stringify(d).includes("p1"), false);
  });
  it("räknar antal på plats per timme i svensk tid", () => {
    const hours = aggregateByHour(shifts, "2026-10-20");
    assert.equal(hours.find(h => h.hour === 15)?.present, 2); // 13 UTC = 15 svensk sommartid
    assert.equal(hours.find(h => h.hour === 8)?.present, 1);
    assert.equal(hours.find(h => h.hour === 17), undefined);
  });
});
