import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canStartRestaurantTrial, RESTAURANT_TRIAL_DAYS, restaurantAppGuide, restaurantFeatureState, restaurantGuideSteps, restaurantVenueStatus } from "./restaurant-features";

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

describe("appens verksamhetskort och kom igång-rad", () => {
  it("visar provmånad, aktiv, pausad och inte aktiverad", () => {
    assert.equal(restaurantVenueStatus({ active: true, restaurant_trial_end: "2027-01-08", stripe_subscription_id: null }), "trial");
    assert.equal(restaurantVenueStatus({ active: true, restaurant_trial_end: "2027-01-08", stripe_subscription_id: "sub_1" }), "active");
    assert.equal(restaurantVenueStatus({ active: true }), "active");
    assert.equal(restaurantVenueStatus({ active: false, restaurant_trial_end: "2026-12-01" }), "paused");
    assert.equal(restaurantVenueStatus({ active: false }), "inactive");
  });
  it("döljer raden efter första stämplingen, för inaktiv verksamhet och medan stämplingarna laddas", () => {
    assert.equal(restaurantAppGuide({ active: true, checkInCount: 1, checkinReady: false }), null);
    assert.equal(restaurantAppGuide({ active: false, checkInCount: 0, checkinReady: false }), null);
    assert.equal(restaurantAppGuide({ active: true, checkInCount: undefined, checkinReady: false }), null);
    assert.deepEqual(restaurantAppGuide({ active: true, checkInCount: 0, checkinReady: false }), { done: 2, total: 3, next: "checkin" });
    assert.deepEqual(restaurantAppGuide({ active: true, checkInCount: 0, checkinReady: true }), { done: 3, total: 3, next: "first-stamp" });
  });
});

describe("Restaurangboken – starta gratis provmånad i appen", () => {
  const venue = { site_brand: "personalloggen", active: false, restaurant_trial_end: null, stripe_subscription_id: null, parent_project_id: null, owner_id: "u1" };
  it("the owner can start the trial once for a venue that never ran", () => {
    assert.equal(canStartRestaurantTrial(venue, "u1"), true);
    assert.equal(RESTAURANT_TRIAL_DAYS, 30);
  });
  it("a used trial, an active venue or a subscription never gives a new free month", () => {
    assert.equal(canStartRestaurantTrial({ ...venue, restaurant_trial_end: "2026-12-01" }, "u1"), false);
    assert.equal(canStartRestaurantTrial({ ...venue, active: true }, "u1"), false);
    assert.equal(canStartRestaurantTrial({ ...venue, stripe_subscription_id: "sub_1" }, "u1"), false);
  });
  it("only the owner, and only on Restaurangboken", () => {
    assert.equal(canStartRestaurantTrial(venue, "u2"), false);
    assert.equal(canStartRestaurantTrial(venue, null), false);
    assert.equal(canStartRestaurantTrial({ ...venue, site_brand: "byggliggaren" }, "u1"), false);
    assert.equal(canStartRestaurantTrial({ ...venue, site_brand: "pizza" }, "u1"), false);
  });
});
