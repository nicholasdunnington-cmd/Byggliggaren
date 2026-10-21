import { expect, test } from "bun:test";
import { latestVisitorUser, retainVisitorRow } from "./visitor-identity";

test("registered visitors without a project remain visible after check-in", () => {
  expect(retainVisitorRow({ user_id: "registered-user", visitor_id: "v", session_id: "s" }, new Set(["v"]), new Set(["s"]))).toBe(true);
});

test("anonymous check-in-only visitors remain excluded", () => {
  expect(retainVisitorRow({ user_id: null, visitor_id: "v", session_id: "s" }, new Set(["v"]), new Set(["s"]))).toBe(false);
});

test("login activity identifies the visitor even when public views were anonymous", () => {
  expect(latestVisitorUser([{ user_id: null, ts: "2026-10-21T11:00:00Z" }, { user_id: "logged-in-user", ts: "2026-10-21T11:01:00Z" }])).toBe("logged-in-user");
});

test("the latest account wins on a shared device", () => {
  expect(latestVisitorUser([{ user_id: "new-account", ts: "2026-10-21T11:02:00Z" }, { user_id: "old-account", ts: "2026-10-21T11:00:00Z" }])).toBe("new-account");
});