import { z } from "zod";

/** `address` is what the field is filled with; `place` is the second line of a suggestion (postcode and locality). */
export type EkAddressSuggestion = { address: string; street: string; locality: string; place: string };
export const ekAddressSearchInput = z.object({ query: z.string().trim().min(3).max(200) });
const feature = z.object({ properties: z.object({
  countrycode: z.string(), street: z.string().optional(), name: z.string().optional(),
  housenumber: z.string().optional(), city: z.string().optional(), town: z.string().optional(),
  village: z.string().optional(), district: z.string().optional(), type: z.string().optional(), postcode: z.string().optional(),
}) });

/** Swedish postcodes as "138 36"; anything that is not five digits is left out rather than guessed. */
export function ekPostcode(value: string | undefined): string {
  const digits = (value ?? "").replace(/\s/g, "");
  return /^\d{5}$/.test(digits) ? `${digits.slice(0, 3)} ${digits.slice(3)}` : "";
}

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
    const place = [ekPostcode(p.postcode), locality.trim()].filter(Boolean).join(" ");
    const address = `${street}, ${place}`;
    if (address.length > 200 || seen.has(address.toLocaleLowerCase("sv"))) continue;
    seen.add(address.toLocaleLowerCase("sv"));
    hits.push({ address, street, locality: locality.trim(), place });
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

/** Separate controls, one stored address; preserve postcode/locality when the house number changes. */
export function ekAddressParts(value: string) {
  const comma = value.indexOf(",");
  const line = (comma < 0 ? value : value.slice(0, comma)).trim();
  const place = comma < 0 ? "" : value.slice(comma + 1).trim();
  const match = /^(.*\S)\s+(\d+[A-Za-z]?(?:\s?[A-Za-z])?)$/.exec(line);
  return { street: match?.[1] ?? line, number: match?.[2] ?? "", place };
}

export function ekAddressWithNumber(value: string, number: string): string {
  const parts = ekAddressParts(value);
  return [[parts.street, number.trim()].filter(Boolean).join(" "), parts.place].filter(Boolean).join(", ");
}

/**
 * Asks the provider straight from the browser. This is the first route: it is one hop instead of two, and the
 * provider refuses connections from the hosting network, which made every published lookup wait for a failure first.
 * `signal` cancels a search the person has already typed past.
 */
export async function fetchEkAddressesDirect(query: string, signal?: AbortSignal): Promise<EkAddressResult> {
  const stop = new AbortController();
  const abort = () => stop.abort();
  const timer = setTimeout(abort, 4000);
  signal?.addEventListener("abort", abort);
  try {
    if (signal?.aborted) return { status: "unavailable", suggestions: [] };
    const response = await fetch(ekAddressUrl(query), { headers: { Accept: "application/json" }, referrerPolicy: "no-referrer", credentials: "omit", signal: stop.signal });
    if (response.ok) return { status: "ok", suggestions: ekAddressSuggestions(await response.json()) };
  } catch { /* reported as unavailable below; the address can always be typed by hand */ }
  finally { clearTimeout(timer); signal?.removeEventListener("abort", abort); }
  return { status: "unavailable", suggestions: [] };
}
