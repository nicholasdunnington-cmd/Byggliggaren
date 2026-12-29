import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
  formatComplianceBellItem,
  formatContactReminderBellItem,
  formatStaleCheckinBellItem,
  shouldShowBellNotices,
  usesBellInApp,
} from "./app-bell-notices";

describe("app-bell-notices", () => {
  it("routes only compliance, stale_checkin and contact_reminder to the bell on Byggliggaren and Restaurangboken", () => {
    for (const brand of ["byggliggaren", "personalloggen"]) {
      assert.equal(usesBellInApp("compliance", brand), true);
      assert.equal(usesBellInApp("stale_checkin", brand), true);
      assert.equal(usesBellInApp("contact_reminder", brand), true);
      assert.equal(usesBellInApp("review", brand), false);
      assert.equal(usesBellInApp("store_notice", brand), false);
    }
    assert.equal(usesBellInApp("contact_reminder", "entreprenadkoll"), false);
    assert.equal(usesBellInApp("compliance", "pizza"), false);
  });

  it("activates bell notices only for signed-in owners/admins in the native app", () => {
    assert.equal(shouldShowBellNotices(true, "byggliggaren", false), true);
    assert.equal(shouldShowBellNotices(true, "personalloggen", false), true);
    assert.equal(shouldShowBellNotices(false, "byggliggaren", false), false);
    assert.equal(shouldShowBellNotices(true, "byggliggaren", true), false);
    assert.equal(shouldShowBellNotices(true, "entreprenadkoll", false), false);
    assert.equal(shouldShowBellNotices(true, "pizza", false), false);
  });

  it("formats compliance, stale check-in and contact reminder items for the bell", () => {
    const comp = formatComplianceBellItem(
      [{ projectId: "p1", projectName: "Kv. Exemplet", missingFields: ["organisationsnummer"], missingPersonalNumbers: 2 }],
      "byggliggaren",
    );
    assert.equal(comp?.title, "Uppgifter saknas");
    assert.equal(comp?.url, "/projects/p1");
    assert.match(comp?.body ?? "", /organisationsnummer och personnummer på 2 arbetare/);

    const stale = formatStaleCheckinBellItem(
      [{ projectId: "p2", projectName: "Bistro Nord", people: 1, maxHours: 19 }],
      16,
      "personalloggen",
    );
    assert.equal(stale?.title, "Personer kvar incheckade");
    assert.equal(stale?.url, "/projects/p2/autologout");
    assert.match(stale?.body ?? "", /1 person varit incheckade i över 19 timmar/);

    const contact = formatContactReminderBellItem();
    assert.equal(contact.url, "/konto");
    assert.equal(contact.hasOptout, false);
  });
});