import { expect, test } from "bun:test";
import { latestOverviewVisitors } from "./visitor-overview";

test("overview shows only the latest 100 visitors without discarding analytics history", () => {
  const visitors = Array.from({ length: 125 }, (_, id) => ({
    id,
    lastSeen: new Date(Date.UTC(2026, 9, 26, 0, id)).toISOString(),
  }));
  const shown = latestOverviewVisitors(visitors);
  expect(shown).toHaveLength(100);
  expect(shown[0].id).toBe(124);
  expect(shown[99].id).toBe(25);
  expect(visitors).toHaveLength(125);
  expect(visitors[0].id).toBe(0);
});