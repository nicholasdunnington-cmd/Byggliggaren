import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { restaurantFeatureState, restaurantGuideSteps } from "./restaurant-features";

const base = { details: true, featuresChosen: false, active: false, staff: 0, qrPrinted: false, scheduling: true, shifts: 0 };

describe("Restaurangboken – valbara funktioner", () => {
  it("a new business starts with schedule, payroll and self-check on, phonebook and location off", () => {
    assert.deepEqual(restaurantFeatureState({}), { scheduling: true, payroll: true, selfcheck: true, phonebook: false, location: false });
  });
  it("turning off the schedule is respected", () => {
    assert.equal(restaurantFeatureState({ scheduling_enabled: false }).scheduling, false);
  });
  it("turning off the food self-check is respected", () => {
    assert.equal(restaurantFeatureState({ selfcheck_enabled: false }).selfcheck, false);
  });
  it("turning off payroll is respected", () => {
    assert.equal(restaurantFeatureState({ payroll_enabled: false }).payroll, false);
  });
});

describe("Restaurangboken – kom igång-guiden", () => {
  it("has six steps when the schedule is on", () => {
    assert.deepEqual(restaurantGuideSteps(base).map((s) => s.key), ["details", "features", "activate", "staff", "qr", "schedule"]);
  });
  it("drops the schedule step when the customer turns the schedule off", () => {
    assert.equal(restaurantGuideSteps({ ...base, scheduling: false }).some((s) => s.key === "schedule"), false);
  });
  it("marks staff and schedule done once someone is added and a shift exists", () => {
    const steps = restaurantGuideSteps({ ...base, staff: 1, shifts: 2, active: true });
    assert.equal(steps.find((s) => s.key === "staff")?.done, true);
    assert.equal(steps.find((s) => s.key === "schedule")?.done, true);
    assert.equal(steps.find((s) => s.key === "activate")?.done, true);
  });
});
