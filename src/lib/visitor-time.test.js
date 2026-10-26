import { expect, test } from "bun:test";
import { createVisibleClock, visitorTime } from "./visitor-time";
import { fetchAnalyticsRows } from "./analytics-pagination";

test("all clicks are retained beyond the 1000-row Data API boundary", async () => {
  const rows = Array.from({ length: 2083 }, (_, id) => ({ id, event_name: "click" }));
  const result = await fetchAnalyticsRows(async (from, to) => ({ data: rows.slice(from, to + 1), error: null }));
  expect(result.data.filter(r => r.event_name === "click")).toHaveLength(2083);
  expect(result.data[2082].id).toBe(2082);
});
test("a failed history page throws instead of displaying incomplete click counts", async () => {
  await expect(fetchAnalyticsRows(async () => ({ data: null, error: { message: "failed" } }))).rejects.toThrow("failed");
});
test("hidden time is excluded and visible time resumes", () => {
  const clock = createVisibleClock(0, true);
  expect(clock.sample(5000, false)).toBe(5000);
  expect(clock.sample(65000, true)).toBe(5000);
  expect(clock.sample(68000, true)).toBe(8000);
});
const base = { session_id: "s", path: "/", ts: "2026-10-26T12:00:00Z" };
const checkpoint = (page_id, active_ms) => ({ ...base, event_name: "page_time", meta: { page_id, active_ms } });
test("last and single-page visits have measured time without double-counting checkpoints", () => {
  const time = visitorTime([base], [checkpoint("p", 0), checkpoint("p", 5000), checkpoint("p", 5000), checkpoint("p", 8000)]);
  expect(time.totalSeconds).toBe(8);
  expect(time.estimatedSeconds).toBe(0);
});
test("page changes add distinct visible durations instead of navigation gaps", () => {
  expect(visitorTime([base], [checkpoint("p", 8000), checkpoint("next", 12000)]).totalSeconds).toBe(20);
});
test("historical estimates remain explicit and long idle gaps are excluded", () => {
  const time = visitorTime([base, { ...base, ts: "2026-10-26T12:00:30Z" }, { ...base, ts: "2026-10-26T13:00:00Z" }], []);
  expect(time.estimatedSeconds).toBe(30);
  expect(time.hasMeasured).toBe(false);
});