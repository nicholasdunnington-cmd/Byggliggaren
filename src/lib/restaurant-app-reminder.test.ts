import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { isDueForAppReminder, reminderFirstName } from "./restaurant-app-reminder";

const base = { site_brand: "personalloggen", parent_project_id: null, active: true };
// Körningen sker på förmiddagen svensk tid.
const now = new Date("2026-12-19T09:15:00Z");

describe("Restaurangbokens appmejl", () => {
  it("skickas dagen efter att verksamheten skapats, även om den skapades sent på kvällen", () => {
    assert.equal(isDueForAppReminder({ ...base, created_at: "2026-12-18T03:19:00Z" }, now), true);
    assert.equal(isDueForAppReminder({ ...base, created_at: "2026-12-18T22:30:00Z" }, now), true);
  });

  it("skickas inte samma dag som verksamheten skapades", () => {
    assert.equal(isDueForAppReminder({ ...base, created_at: "2026-12-19T06:00:00Z" }, now), false);
    // 23:30 UTC den 18:e är redan den 19:e i Sverige.
    assert.equal(isDueForAppReminder({ ...base, created_at: "2026-12-18T23:30:00Z" }, now), false);
  });

  it("skickas inte i efterhand till äldre verksamheter", () => {
    assert.equal(isDueForAppReminder({ ...base, created_at: "2026-12-10T10:00:00Z" }, now), false);
  });

  it("gäller bara aktiva huvudverksamheter på Restaurangboken", () => {
    const created_at = "2026-12-18T10:00:00Z";
    assert.equal(isDueForAppReminder({ ...base, created_at, site_brand: "byggliggaren" }, now), false);
    assert.equal(isDueForAppReminder({ ...base, created_at, site_brand: "pizzaregistret" }, now), false);
    assert.equal(isDueForAppReminder({ ...base, created_at, parent_project_id: "x" }, now), false);
    assert.equal(isDueForAppReminder({ ...base, created_at, active: false }, now), false);
  });

  it("hälsar med förnamn med stor bokstav", () => {
    assert.equal(reminderFirstName("aathira khusi bhaskar"), "Aathira");
    assert.equal(reminderFirstName("  "), undefined);
    assert.equal(reminderFirstName(null), undefined);
  });
});
