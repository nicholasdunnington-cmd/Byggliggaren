/** Browser-only: mobilens position vid in- och utcheckning, delad av QR-sidan och Mina pass. */
export type Pos = { lat: number; lng: number; accuracy: number };

// Cache the last known position so the check-in button never has to wait for GPS.
let cachedPos: { pos: Pos; at: number } | null = null;

export function getPosition(timeout: number, maximumAge: number): Promise<Pos | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    let settled = false;
    const finish = (p: Pos | null) => {
      if (settled) return;
      settled = true;
      resolve(p);
    };
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        cachedPos = { pos: p, at: Date.now() };
        finish(p);
      },
      () => finish(null),
      { enableHighAccuracy: false, timeout, maximumAge },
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
