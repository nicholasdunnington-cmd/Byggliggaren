import { describe, it } from "node:test";
import assert from "node:assert/strict";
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
    assert.equal(rows.length, 1);
    assert.equal(rows[0].total, 9);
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
    assert.equal(rows.length, 1);
    // 04:29→14:39 UTC = 10,17 h – inte 0,25 h från den andra incheckningen
    assert.ok(Math.abs(rows[0].total - 10.17) < 0.01, `förväntade ~10,17 h, fick ${rows[0].total}`);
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
    assert.equal(rows.length, 1);
    assert.equal(rows[0].total, 9);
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
    assert.equal(rows[0].total, 9);
  });

  it("behåller registrerat intervall utan påhittad midnattskapning", () => {
    // In 07:00 måndag, Ut 06:30 tisdag (Stockholm, UTC+1) → 17 h på måndagen
    const rows = computeHours(
      [ev("in", "2026-10-26T06:00:00Z"), ev("out", "2026-10-27T05:30:00Z")],
      [emp],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].days.length, 1);
    assert.equal(rows[0].days[0].date, "2026-10-26");
    assert.equal(rows[0].total, 23.5);
  });

  it("ändrar aldrig en faktisk sluttid för pass över 24 timmar", () => {
    // In måndag 07:00, Ut onsdag 08:00 → 17 h på måndagen (inte 0)
    const rows = computeHours(
      [ev("in", "2026-10-26T06:00:00Z"), ev("out", "2026-10-28T07:00:00Z")],
      [emp],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].total, 49);
  });

  it("behåller rimliga nattpass under 16 h över midnatt", () => {
    // In 22:00, Ut 06:00 nästa dag = 8 h, bokförs på incheckningsdagen
    const rows = computeHours(
      [ev("in", "2026-10-26T21:00:00Z"), ev("out", "2026-10-27T05:00:00Z")],
      [emp],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].days[0].date, "2026-10-26");
    assert.equal(rows[0].total, 8);
  });

  it("glömd utcheckning: nästa dags incheckning startar ett nytt pass", () => {
    // Mån in 07:00 utan ut, tis in 07:00 ut 16:00 → tisdag 9 h, måndag 0 (granskas)
    const rows = computeHours(
      [ev("in", "2026-10-26T06:00:00Z"), ev("in", "2026-10-27T06:00:00Z"), ev("out", "2026-10-27T15:00:00Z")],
      [emp],
    );
    assert.deepEqual(rows[0].days, [{ date: "2026-10-27", hours: 9 }]);
  });
});
