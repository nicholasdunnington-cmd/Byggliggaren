import { test, expect, afterEach } from "vitest";
import { getPrecisePosition } from "./checkin-position";

type Ok = (p: GeolocationPosition) => void;
type Fail = (e: GeolocationPositionError) => void;
const fix = (accuracy: number, lat = 57.7) => ({ coords: { latitude: lat, longitude: 12.9, accuracy } }) as GeolocationPosition;
const error = (code: number) => ({ code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }) as GeolocationPositionError;

function install(geo: Partial<Geolocation>) {
  Object.defineProperty(globalThis, "navigator", { value: { geolocation: geo }, configurable: true });
}
afterEach(() => { Object.defineProperty(globalThis, "navigator", { value: undefined, configurable: true }); });

test("enforced checks ask for a fresh high-accuracy fix and keep the most precise one", async () => {
  let options: PositionOptions | undefined;
  let cleared = false;
  install({
    watchPosition: (ok: Ok, _f?: Fail | null, o?: PositionOptions) => {
      options = o;
      queueMicrotask(() => { ok(fix(400)); ok(fix(90)); ok(fix(12)); });
      return 7;
    },
    clearWatch: () => { cleared = true; },
  });
  const pos = await getPrecisePosition();
  expect(options).toMatchObject({ enableHighAccuracy: true, maximumAge: 0 });
  expect(pos?.accuracy).toBe(12);
  expect(cleared).toBe(true);
});

test("a fix that already settles the answer ends the wait", async () => {
  install({
    watchPosition: (ok: Ok) => { queueMicrotask(() => ok(fix(80))); return 1; },
    clearWatch: () => {},
  });
  expect((await getPrecisePosition((p) => p.accuracy <= 100))?.accuracy).toBe(80);
});

test("denied location access gives no position", async () => {
  install({
    watchPosition: (_ok: Ok, fail?: Fail | null) => { queueMicrotask(() => fail?.(error(1))); return 1; },
    clearWatch: () => {},
  });
  expect(await getPrecisePosition()).toBeNull();
});

test("without GPS contact a fresh coarse position is used instead of blocking", async () => {
  let fallback: PositionOptions | undefined;
  install({
    watchPosition: (_ok: Ok, fail?: Fail | null) => { queueMicrotask(() => fail?.(error(3))); return 1; },
    clearWatch: () => {},
    getCurrentPosition: (ok: Ok, _f?: Fail | null, o?: PositionOptions) => { fallback = o; ok(fix(300)); },
  });
  const pos = await getPrecisePosition();
  expect(pos?.accuracy).toBe(300);
  expect(fallback).toMatchObject({ enableHighAccuracy: false, maximumAge: 0 });
});
