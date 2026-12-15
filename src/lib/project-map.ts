export type MapPosition = { lat: number; lng: number };
export function validPosition(lat: unknown, lng: unknown): MapPosition | null {
  return typeof lat === "number" && Number.isFinite(lat) && Math.abs(lat) <= 90 &&
    typeof lng === "number" && Number.isFinite(lng) && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
export function savedFormPosition(f: FormData, addressUnchanged: boolean, previous: MapPosition | null): MapPosition | null {
  const lat = f.get("map_lat"), lng = f.get("map_lng");
  if (typeof lat === "string" && lat !== "" && typeof lng === "string" && lng !== "") return validPosition(Number(lat), Number(lng));
  return addressUnchanged ? previous : null;
}
export function radiusRing(position: MapPosition, meters: number): [number, number][] {
  const ring: [number, number][] = [];
  const r = meters / 6371000, lat = position.lat * Math.PI / 180, lng = position.lng * Math.PI / 180;
  for (let i = 0; i <= 64; i++) {
    const a = i / 64 * Math.PI * 2;
    const y = Math.asin(Math.sin(lat) * Math.cos(r) + Math.cos(lat) * Math.sin(r) * Math.cos(a));
    const x = lng + Math.atan2(Math.sin(a) * Math.sin(r) * Math.cos(lat), Math.cos(r) - Math.sin(lat) * Math.sin(y));
    ring.push([x * 180 / Math.PI, y * 180 / Math.PI]);
  }
  return ring;
}
