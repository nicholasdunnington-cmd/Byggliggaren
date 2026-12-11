import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SHIFT_PRESETS, canOpenForCover, departmentKey, initialDayIndex, shiftHours } from "./restaurant-shifts";

describe("Restaurangboken – schema och lediga pass", () => {
  it("only a published shift that has not passed and is not already offered can be put out as open", () => {
    const today = "2026-12-11";
    assert.equal(canOpenForCover({ published: true, shift_date: "2026-12-12" }, today, false), true);
    assert.equal(canOpenForCover({ published: true, shift_date: today }, today, false), true);
    assert.equal(canOpenForCover({ published: false, shift_date: "2026-12-12" }, today, false), false);
    assert.equal(canOpenForCover({ published: true, shift_date: "2026-12-10" }, today, false), false);
    assert.equal(canOpenForCover({ published: true, shift_date: "2026-12-12" }, today, true), false);
  });
  it("every quick shift ends after it starts on the same day", () => {
    for (const p of SHIFT_PRESETS) assert.ok(p.end > p.start, p.label);
    assert.equal(shiftHours({ start_time: "10:30:00", end_time: "15:30:00" }), 5);
  });
  it("departments get their own colour and unknown ones a neutral colour", () => {
    assert.deepEqual(["Matsal", "Kök", "Bar", "Disk", "Kassa", null].map(departmentKey), ["matsal", "kok", "bar", "disk", "ovrigt", "ovrigt"]);
  });
  it("the phone view opens on today within the shown week, otherwise on Monday", () => {
    const week = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"];
    assert.equal(initialDayIndex(week, "2026-12-11"), 4);
    assert.equal(initialDayIndex(week, "2026-12-20"), 0);
  });
});
