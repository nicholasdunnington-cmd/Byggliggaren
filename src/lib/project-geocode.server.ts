import { validPosition, type MapPosition } from "./project-map";
export async function geocodeAddress(query: string): Promise<MapPosition | null> {
  if (!query.trim()) return null;
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=se&q=${encodeURIComponent(query)}&limit=1`;
    const res = await fetch(url, { headers: { "User-Agent": "Byggliggaren/1.0", "Accept-Language": "sv" }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = await res.json() as { lat: string; lon: string }[];
    const first = data[0];
    return first ? validPosition(Number(first.lat), Number(first.lon)) : null;
  } catch { return null; }
}
