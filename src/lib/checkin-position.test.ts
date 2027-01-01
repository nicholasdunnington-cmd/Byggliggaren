import { test, expect, afterEach } from "vitest";
import { getPosition, getPrecisePosition, type PositionFailure } from "./checkin-position";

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

test("denied access is distinguished from an unavailable position and never falls back", async () => {
  const failures: PositionFailure[] = [];
  let fallback = false;
  install({
    watchPosition: (_ok: Ok, fail?: Fail | null) => { queueMicrotask(() => fail?.(error(1))); return 1; },
    clearWatch: () => {},
    getCurrentPosition: () => { fallback = true; },
  });
  expect(await getPrecisePosition(undefined, (reason) => failures.push(reason))).toBeNull();
  expect(failures).toEqual(["denied"]);
  expect(fallback).toBe(false);
});

test("a failed coarse fallback reports unavailable, not denied", async () => {
  const failures: PositionFailure[] = [];
  install({
    watchPosition: (_ok: Ok, fail?: Fail | null) => { queueMicrotask(() => fail?.(error(2))); return 1; },
    clearWatch: () => {},
    getCurrentPosition: (_ok: Ok, fail?: Fail | null) => { fail?.(error(3)); },
  });
  expect(await getPrecisePosition(undefined, (reason) => failures.push(reason))).toBeNull();
  expect(failures).toEqual(["unavailable"]);
});

test("denial during the fallback remains a permission error", async () => {
  const failures: PositionFailure[] = [];
  install({ getCurrentPosition: (_ok: Ok, fail?: Fail | null) => { fail?.(error(1)); } });
  expect(await getPosition(20, 0, false, (reason) => failures.push(reason))).toBeNull();
  expect(failures).toEqual(["denied"]);
});

test("retry requests a new position after a denial", async () => {
  let attempts = 0;
  install({
    watchPosition: (ok: Ok, fail?: Fail | null) => { attempts++; queueMicrotask(() => attempts === 1 ? fail?.(error(1)) : ok(fix(10))); return attempts; },
    clearWatch: () => {},
  });
  expect(await getPrecisePosition()).toBeNull();
  expect((await getPrecisePosition())?.accuracy).toBe(10);
  expect(attempts).toBe(2);
});
