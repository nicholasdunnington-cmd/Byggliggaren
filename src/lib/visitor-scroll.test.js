import { expect, test } from "bun:test";
import { maxScrollByPath, scrollByPath, scrollPercent } from "./visitor-scroll";

const cp = (page_id, scroll_pct, path = "/", session_id = "s") => ({ session_id, path, event_name: "page_time", meta: { page_id, active_ms: 1000, scroll_pct } });

test("scroll depth counts the bottom of the visible screen", () => {
  expect(scrollPercent(0, 800, 4000)).toBe(20);
  expect(scrollPercent(1200, 800, 4000)).toBe(50);
  expect(scrollPercent(3200, 800, 4000)).toBe(100);
});
test("a page shorter than the screen counts as fully seen", () => {
  expect(scrollPercent(0, 900, 700)).toBe(100);
});
test("repeated checkpoints for one page view keep the deepest scroll, not a sum", () => {
  const stats = scrollByPath([cp("a", 20), cp("a", 60), cp("a", 40)]);
  expect(stats.get("/")).toEqual({ avg: 60, samples: 1, readToEnd: 0 });
});
test("page average spans page views and counts views read to the end", () => {
  const stats = scrollByPath([cp("a", 30), cp("b", 90, "/", "t"), cp("c", 100, "/pris")]);
  expect(stats.get("/")).toEqual({ avg: 60, samples: 2, readToEnd: 1 });
  expect(stats.get("/pris")?.readToEnd).toBe(1);
});
test("older checkpoints without scroll data are left out instead of counted as 0 %", () => {
  const old = { session_id: "s", path: "/", event_name: "page_time", meta: { page_id: "x", active_ms: 5000 } };
  expect(scrollByPath([old, cp("a", 80)]).get("/")).toEqual({ avg: 80, samples: 1, readToEnd: 0 });
});
test("a visitor's page shows their deepest scroll across visits", () => {
  expect(maxScrollByPath([cp("a", 40), cp("b", 75, "/", "t")]).get("/")).toBe(75);
});
