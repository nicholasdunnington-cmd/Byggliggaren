import { z } from "zod";

export type EkAddressSuggestion = { address: string; street: string; locality: string };
export const ekAddressSearchInput = z.object({ query: z.string().trim().min(3).max(200) });
const feature = z.object({ properties: z.object({
  countrycode: z.string(), street: z.string().optional(), name: z.string().optional(),
  housenumber: z.string().optional(), city: z.string().optional(), town: z.string().optional(),
  village: z.string().optional(), district: z.string().optional(), type: z.string().optional(),
}) });

/** Only actual Swedish street/address results; no guessed house or ROT numbers. */
export function ekAddressSuggestions(payload: unknown): EkAddressSuggestion[] {
  const collection = z.object({ features: z.array(z.unknown()) }).safeParse(payload);
  if (!collection.success) return [];
  const hits: EkAddressSuggestion[] = [];
  const seen = new Set<string>();
  for (const raw of collection.data.features) {
    const parsed = feature.safeParse(raw);
    if (!parsed.success) continue;
    const p = parsed.data.properties;
    if (p.countrycode.toUpperCase() !== "SE") continue;
    const streetName = p.street || (p.type === "street" ? p.name : "");
    const locality = p.city || p.town || p.village || p.district;
    if (!streetName?.trim() || !locality?.trim()) continue;
    const street = [streetName.trim(), p.housenumber?.trim()].filter(Boolean).join(" ");
    const address = `${street}, ${locality.trim()}`;
    if (address.length > 200 || seen.has(address.toLocaleLowerCase("sv"))) continue;
    seen.add(address.toLocaleLowerCase("sv"));
    hits.push({ address, street, locality: locality.trim() });
    if (hits.length === 5) break;
  }
  return hits;
}

/** The provider's search address for a query; shared by the server call and the browser fallback. */
export function ekAddressUrl(query: string): URL {
  const url = new URL("https://photon.komoot.io/api/");
  url.search = new URLSearchParams({ q: query, countrycode: "SE", limit: "10" }).toString();
  return url;
}

export type EkAddressResult = { status: "ok" | "unavailable"; suggestions: EkAddressSuggestion[] };

/**
 * Asks the provider straight from the browser. Used only when the server route cannot reach it:
 * the provider refuses connections from the hosting network, which made every published lookup fail.
 */
export async function fetchEkAddressesDirect(query: string): Promise<EkAddressResult> {
  try {
    const response = await fetch(ekAddressUrl(query), { headers: { Accept: "application/json" }, referrerPolicy: "no-referrer", credentials: "omit", signal: AbortSignal.timeout(8000) });
    if (response.ok) return { status: "ok", suggestions: ekAddressSuggestions(await response.json()) };
  } catch { /* reported as unavailable below; the address can always be typed by hand */ }
  return { status: "unavailable", suggestions: [] };
}
