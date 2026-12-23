import { expect, test } from "bun:test";
import { startedFilmSites, latestOverviewVisitors } from "./visitor-overview";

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

test("film flag requires playback on the matching site, not a button click", () => {
  expect(startedFilmSites([
    { event_name: "click", target: "Se filmen", site: "byggliggaren" },
    { event_name: "film_started", target: "personalloggen", site: "byggliggaren" },
    { event_name: "film_started", target: "pizza", site: "pizza" },
  ])).toEqual([]);
});

test("film flags preserve each site's playback once even after resuming", () => {
  expect(startedFilmSites([
    { event_name: "film_started", target: "byggliggaren", site: "byggliggaren" },
    { event_name: "film_started", target: "byggliggaren", site: "byggliggaren" },
    { event_name: "film_started", target: "personalloggen", site: "personalloggen" },
  ])).toEqual(["Byggliggaren", "Restaurangboken"]);
});

test("Entreprenadkoll film flag requires its own playback and is deduplicated", () => {
  expect(startedFilmSites([
    { event_name: "click", target: "entreprenadkoll", site: "entreprenadkoll" },
    { event_name: "film_started", target: "entreprenadkoll", site: "byggliggaren" },
    { event_name: "film_started", target: "entreprenadkoll", site: "entreprenadkoll" },
    { event_name: "film_started", target: "entreprenadkoll", site: "entreprenadkoll" },
  ])).toEqual(["Entreprenadkoll"]);
});
