import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { restaurantFeatureState, restaurantGuideSteps } from "./restaurant-features";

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
  it("has three steps and the business itself is already done", () => {
    const steps = restaurantGuideSteps({ active: false, checkinReady: false });
    assert.deepEqual(steps.map((s) => s.key), ["created", "activate", "checkin"]);
    assert.deepEqual(steps.map((s) => s.done), [true, false, false]);
  });
  it("activation and check-in are ticked independently", () => {
    assert.deepEqual(restaurantGuideSteps({ active: true, checkinReady: false }).map((s) => s.done), [true, true, false]);
    assert.deepEqual(restaurantGuideSteps({ active: true, checkinReady: true }).map((s) => s.done), [true, true, true]);
  });
});
