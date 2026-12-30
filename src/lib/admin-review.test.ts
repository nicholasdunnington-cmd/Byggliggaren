import { describe, expect, it } from "vitest";
import {
  filterProjectsByStatus,
  filterReviewAnalytics,
  isCountedActiveProject,
  isVisitorReview,
} from "./admin-review";

describe("reviewprojekt och review-konton", () => {
  it("räknar inte aktiva reviewprojekt eller projekt med review-ägare som aktiva projekt", () => {
    expect(isCountedActiveProject({ active: true, is_review: false, owner_is_review: false })).toBe(true);
    expect(isCountedActiveProject({ active: true, is_review: true, owner_is_review: false })).toBe(false);
    expect(isCountedActiveProject({ active: true, is_review: false, owner_is_review: true })).toBe(false);
    expect(isCountedActiveProject({ active: false, is_review: false, owner_is_review: false })).toBe(false);
  });

  it("filtrerar projektlistan på enbart aktiva, inaktiva eller alla", () => {
    const rows = [
      { id: "real", active: true, is_review: false, owner_is_review: false },
      { id: "rev", active: true, is_review: true, owner_is_review: true },
      { id: "off", active: false, is_review: false, owner_is_review: false },
    ];
    expect(filterProjectsByStatus(rows, "active").map((r) => r.id)).toEqual(["real"]);
    expect(filterProjectsByStatus(rows, "inactive").map((r) => r.id)).toEqual(["off"]);
    expect(filterProjectsByStatus(rows, "all").map((r) => r.id)).toEqual(["real", "rev", "off"]);
  });

  it("döljer review-konton och deras anonyma besök på samma enhet när review är av", () => {
    const views = [
      { user_id: null, visitor_id: "v-rev", session_id: "s1" },
      { user_id: "u-rev", visitor_id: "v-rev", session_id: "s2" },
      { user_id: null, visitor_id: "v-anon-rev", session_id: "s3" },
      { user_id: "u-real", visitor_id: "v-real", session_id: "s4" },
    ];
    const events = [
      { user_id: null, visitor_id: "v-rev", session_id: "s1" },
      { user_id: "u-real", visitor_id: "v-real", session_id: "s4" },
    ];
    const hidden = filterReviewAnalytics(views, events, new Set(["u-rev"]), new Set(["v-anon-rev"]), false);
    expect(hidden.views.map((v) => v.visitor_id)).toEqual(["v-real"]);
    expect(hidden.events.map((e) => e.visitor_id)).toEqual(["v-real"]);

    const shown = filterReviewAnalytics(views, events, new Set(["u-rev"]), new Set(["v-anon-rev"]), true);
    expect(shown.views).toHaveLength(4);
    expect(shown.events).toHaveLength(2);
  });

  it("känner igen både inloggade och anonyma review-besökare", () => {
    expect(isVisitorReview("v1", "u1", new Set(["u1"]), new Set())).toBe(true);
    expect(isVisitorReview("v2", null, new Set(), new Set(["v2"]))).toBe(true);
    expect(isVisitorReview("v3", "u3", new Set(["u1"]), new Set(["v2"]))).toBe(false);
  });
});