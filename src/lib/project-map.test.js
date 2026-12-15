import { test, expect } from "bun:test";
import { radiusRing, savedFormPosition, validPosition } from "./project-map";
import { haversineMeters } from "./location.types";
test("a new address clears old coordinates until a new position is chosen", () => {
  const f = new FormData();
  expect(savedFormPosition(f, false, { lat: 57.7, lng: 12.9 })).toBeNull();
  expect(savedFormPosition(f, true, { lat: 57.7, lng: 12.9 })).toEqual({ lat: 57.7, lng: 12.9 });
});
test("an explicitly adjusted pin is the saved position and out-of-range coordinates are rejected", () => {
  const f = new FormData(); f.set("map_lat", "57.71"); f.set("map_lng", "12.94");
  expect(savedFormPosition(f, false, null)).toEqual({ lat: 57.71, lng: 12.94 });
  expect(validPosition(91, 12)).toBeNull(); expect(validPosition(57, Infinity)).toBeNull();
  expect(validPosition(0, 0)).toEqual({ lat: 0, lng: 0 });
});
test("the map circle represents the selected distance in meters", () => {
  for (const meters of [200, 500, 2000]) {
    const p = { lat: 57.7, lng: 12.9 }, ring = radiusRing(p, meters);
    expect(ring).toHaveLength(65);
    for (const [lng, lat] of ring) expect(haversineMeters(p.lat, p.lng, lat, lng)).toBeCloseTo(meters, 4);
  }
});
