import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { freeSiteSlots, maxExtraSites, subscriptionsWithFreeSlots, RESTAURANT_SITES_PER_SUBSCRIPTION } from "./restaurant-sites";

const me = "u1";
const main = { id: "a", name: "Kafé A", owner_id: me, parent_project_id: null, site_brand: "personalloggen" };

describe("Restaurangboken – tre verksamhetsställen per abonnemang", () => {
  it("one subscription includes three sites", () => {
    assert.equal(RESTAURANT_SITES_PER_SUBSCRIPTION, 3);
  });
  it("a new subscription can add at most two extra sites in the form", () => {
    assert.equal(maxExtraSites(null), 2);
  });
  it("a subscription with one extra site has room for one more", () => {
    const rows = [main, { id: "b", name: "B", owner_id: me, parent_project_id: "a", site_brand: "personalloggen" }];
    assert.equal(freeSiteSlots("a", rows), 1);
    assert.equal(maxExtraSites({ free: 1 }), 0);
  });
  it("a full subscription with three sites is not offered", () => {
    const rows = [main, { id: "b", name: "B", owner_id: me, parent_project_id: "a" }, { id: "c", name: "C", owner_id: me, parent_project_id: "a" }];
    assert.equal(freeSiteSlots("a", rows), 0);
    assert.deepEqual(subscriptionsWithFreeSlots(rows, me), []);
  });
  it("only the user's own main businesses are offered", () => {
    const rows = [main, { id: "x", name: "Annans", owner_id: "u2", parent_project_id: null, site_brand: "personalloggen" }];
    assert.deepEqual(subscriptionsWithFreeSlots(rows, me).map((s) => s.id), ["a"]);
  });
});
