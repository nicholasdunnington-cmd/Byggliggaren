import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { compareSubscriptionRenewal, DEFAULT_SUBSCRIPTION_SORT } from "./subscription-renewal-sort";

describe("subscription default ordering", () => {
  it("defaults to the earliest next payment first", () => {
    assert.deepEqual(DEFAULT_SUBSCRIPTION_SORT, { key: "renewal", dir: "asc" });
    const dates = [1799107200, 1798761600, 1799020800];
    assert.deepEqual(dates.sort((a, b) => compareSubscriptionRenewal(a, b, DEFAULT_SUBSCRIPTION_SORT.dir)), [1798761600, 1799020800, 1799107200]);
  });
  it("puts subscriptions without renewal dates last", () => {
    for (const dir of ["asc", "desc"] as const) {
      assert.equal(compareSubscriptionRenewal(null, 1798761600, dir), 1);
      assert.equal(compareSubscriptionRenewal(1798761600, null, dir), -1);
      assert.equal(compareSubscriptionRenewal(null, null, dir), 0);
    }
  });
});