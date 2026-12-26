import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { freeSiteSlots, groupSites, maxExtraSites, siteGroupOf, sitesLabel, subscriptionsWithFreeSlots, RESTAURANT_SITES_PER_SUBSCRIPTION } from "./restaurant-sites";

const me = "u1";
const main = { id: "a", name: "Kafé A", owner_id: me, parent_project_id: null, site_brand: "personalloggen" };

describe("Restaurangboken – ett verksamhetsställe per abonnemang", () => {
  it("one subscription covers one site", () => {
    assert.equal(RESTAURANT_SITES_PER_SUBSCRIPTION, 1);
  });
  it("the form never offers extra sites in the same subscription", () => {
    assert.equal(maxExtraSites(null), 0);
    assert.equal(maxExtraSites({ free: 1 }), 0);
  });
  it("no existing business has room for another site", () => {
    const rows = [main, { id: "d", name: "Annat kafé", owner_id: me, parent_project_id: null, site_brand: "personalloggen" }];
    assert.equal(freeSiteSlots("a", rows), 0);
    assert.deepEqual(subscriptionsWithFreeSlots(rows, me), []);
  });
});

describe("Restaurangboken – äldre kopplade ställen visas under sin huvudverksamhet", () => {
  const rows = [
    main,
    { id: "b", name: "Söder", owner_id: me, parent_project_id: "a", site_brand: "personalloggen" },
    { id: "c", name: "Torget", owner_id: me, parent_project_id: "a", site_brand: "personalloggen" },
    { id: "d", name: "Annat kafé", owner_id: me, parent_project_id: null, site_brand: "personalloggen" },
  ];
  it("three sites in one subscription become one row with two extra sites", () => {
    const groups = groupSites(rows);
    assert.deepEqual(groups.map((g) => g.id), ["a", "d"]);
    assert.deepEqual(groups[0].sites.map((s) => s.id), ["b", "c"]);
    assert.equal(groups[1].sites.length, 0);
  });
  it("an extra site whose main business is not in the list is still shown", () => {
    const groups = groupSites([rows[1]]);
    assert.deepEqual(groups.map((g) => g.id), ["b"]);
  });
  it("the site selector lists the main business first, from any site in the group", () => {
    assert.deepEqual(siteGroupOf(rows, "c").map((s) => s.id), ["a", "b", "c"]);
    assert.deepEqual(siteGroupOf(rows, "a").map((s) => s.id), ["a", "b", "c"]);
    assert.deepEqual(siteGroupOf(rows, "d").map((s) => s.id), ["d"]);
  });
  it("the label counts all sites including the main business", () => {
    assert.equal(sitesLabel(3), "3 verksamhetsställen");
    assert.equal(sitesLabel(1), "1 verksamhetsställe");
  });
});
