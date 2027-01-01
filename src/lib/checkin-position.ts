/** Browser-only: mobilens position vid in- och utcheckning, delad av QR-sidan och Mina pass. */
import { LOCATION_GOOD_ACCURACY_METERS } from "./location-check";

export type Pos = { lat: number; lng: number; accuracy: number };
export type PositionFailure = "denied" | "unavailable";

// Cache the last known position so the check-in button never has to wait for GPS.
let cachedPos: { pos: Pos; at: number } | null = null;

function toPos(pos: GeolocationPosition): Pos {
  return { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
}

export function getPosition(timeout: number, maximumAge: number, highAccuracy = false, onFailure?: (reason: PositionFailure) => void): Promise<Pos | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      onFailure?.("unavailable");
      resolve(null);
      return;
    }
    let settled = false;
    const finish = (p: Pos | null) => {
      if (settled) return;
      settled = true;
      if (!p) onFailure?.("unavailable");
      resolve(p);
    };
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = toPos(pos);
        cachedPos = { pos: p, at: Date.now() };
        finish(p);
      },
      (err) => { if (!settled && err.code === 1) { onFailure?.("denied"); settled = true; resolve(null); } else finish(null); },
      { enableHighAccuracy: highAccuracy, timeout, maximumAge },
    );
    // Hard cap so a hanging GPS request never blocks the UI.
    setTimeout(() => finish(null), timeout + 200);
  });
}

// Fast read used at the moment of check-in: prefer a fresh cached fix.
export async function readLocation(): Promise<Pos | null> {
  if (cachedPos && Date.now() - cachedPos.at < 5 * 60 * 1000) return cachedPos.pos;
  return getPosition(2500, 5 * 60 * 1000);
}

/** Väljer den bästa av två positioner: den med minst felmarginal. */
export function betterPosition(a: Pos | null, b: Pos | null): Pos | null {
  if (!a) return b;
  if (!b) return a;
  return b.accuracy < a.accuracy ? b : a;
}

const PRECISE_WAIT_MS = 9000;
const PRECISE_FALLBACK_MS = 6000;

/**
 * Position för platskravet: alltid nymätt och med telefonens bästa precision.
 * Telefonen får förbättra positionen i några sekunder; vi nöjer oss så snart
 * den är noggrann nog eller `enough` säger att svaret redan är avgjort. Får
 * telefonen ingen GPS-kontakt (t.ex. inomhus) används en nymätt grövre
 * position i stället, hellre än att stoppa personen helt.
 */
export function getPrecisePosition(enough?: (p: Pos) => boolean, onFailure?: (reason: PositionFailure) => void): Promise<Pos | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      onFailure?.("unavailable");
      resolve(null);
      return;
    }
    const geo = navigator.geolocation;
    let best: Pos | null = null;
    let settled = false;
    let watchId: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const stop = () => {
      if (watchId !== null) geo.clearWatch(watchId);
      if (timer !== null) clearTimeout(timer);
      watchId = null;
      timer = null;
    };
    const finish = (p: Pos | null) => {
      if (settled) return;
      settled = true;
      stop();
      if (p) cachedPos = { pos: p, at: Date.now() };
      resolve(p);
    };
    const fallback = () => {
      if (settled) return;
      stop();
      if (best) { finish(best); return; }
      void getPosition(PRECISE_FALLBACK_MS, 0, false, onFailure).then(finish);
    };
    try {
      watchId = geo.watchPosition(
        (raw) => {
          best = betterPosition(best, toPos(raw));
          if (best && (best.accuracy <= LOCATION_GOOD_ACCURACY_METERS || enough?.(best))) finish(best);
        },
        (err) => {
          // Nekad platsåtkomst går inte att vänta bort.
          if (err.code === err.PERMISSION_DENIED) { if (!settled) onFailure?.("denied"); finish(null); }
          else fallback();
        },
        { enableHighAccuracy: true, timeout: PRECISE_WAIT_MS, maximumAge: 0 },
      );
    } catch {
      fallback();
      return;
    }
    timer = setTimeout(fallback, PRECISE_WAIT_MS);
  });
}
