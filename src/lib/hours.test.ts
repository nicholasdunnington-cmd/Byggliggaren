import { describe, expect, it } from "bun:test";
import { computeHours, type CheckInEvent, type EmployeeInfo } from "./hours";

const emp: EmployeeInfo = {
  id: "e1",
  name: "Oskar Lundgren",
  personal_number: null,
  company_name: "Test AB",
  company_org_nr: null,
};

function ev(type: "in" | "out", ts: string): CheckInEvent {
  return { employee_id: "e1", type, ts };
}

describe("computeHours", () => {
  it("räknar en normal dag in→ut", () => {
    const rows = computeHours(
      [ev("in", "2026-10-26T07:00:00Z"), ev("out", "2026-10-26T16:00:00Z")],
      [emp],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].total).toBe(9);
  });

  it("ignorerar en dubbel incheckning – första starttiden behålls (Oskar 5 okt)", () => {
    // In 06:29, felaktig extra In 16:24, Ut 16:39 (Stockholm-tid, UTC+2 i oktober)
    const rows = computeHours(
      [
        ev("in", "2026-10-05T04:29:00Z"),
        ev("in", "2026-10-05T14:24:00Z"),
        ev("out", "2026-10-05T14:39:00Z"),
      ],
      [emp],
    );
    expect(rows).toHaveLength(1);
    // 04:29→14:39 UTC = 10,17 h – inte 0,25 h från den andra incheckningen
    expect(rows[0].total).toBeCloseTo(10.17, 2);
  });

  it("ignorerar en dubbel utcheckning utan öppen session", () => {
    const rows = computeHours(
      [
        ev("in", "2026-10-26T07:00:00Z"),
        ev("out", "2026-10-26T16:00:00Z"),
        ev("out", "2026-10-26T16:05:00Z"),
      ],
      [emp],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].total).toBe(9);
  });

  it("stödjer flera pass samma dag (in→ut→in→ut)", () => {
    const rows = computeHours(
      [
        ev("in", "2026-10-26T06:00:00Z"),
        ev("out", "2026-10-26T11:00:00Z"),
        ev("in", "2026-10-26T12:00:00Z"),
        ev("out", "2026-10-26T16:00:00Z"),
      ],
      [emp],
    );
    expect(rows[0].total).toBe(9);
  });
});
