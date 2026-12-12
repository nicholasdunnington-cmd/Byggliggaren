import { it } from "node:test";
import assert from "node:assert/strict";
import { staffViews } from "./staff-home";
it("shows the four staff destinations when scheduling is enabled", () => {
  assert.deepEqual(staffViews([{ scheduling: true }]), ["stamp", "schedule", "vacant", "hours"]);
});
it("hides schedule and available shifts when the manager disables scheduling", () => {
  assert.deepEqual(staffViews([{ scheduling: false }]), ["stamp", "hours"]);
});
it("retains scheduling for staff with at least one enabled restaurant", () => {
  assert.deepEqual(staffViews([{ scheduling: false }, { scheduling: true }]), ["stamp", "schedule", "vacant", "hours"]);
});
