import { ekAddressSuggestions, type EkAddressSuggestion } from "./ek-address";

/** Only Photon receives the query; never use Nominatim for autocomplete. */
export async function fetchEkAddresses(query: string) {
  const url = new URL("https://photon.komoot.io/api/");
  url.search = new URLSearchParams({ q: query, countrycode: "SE", limit: "10" }).toString();
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json", "Accept-Language": "sv", "User-Agent": "Entreprenadkoll/1.0 (+https://entreprenadkoll.se)" },
        signal: AbortSignal.timeout(10000),
      });
      if (response.ok) return { status: "ok" as const, suggestions: ekAddressSuggestions(await response.json()) };
      // Do not retry rate limits or denied requests. One retry for temporary server failures.
      console.warn("EK address provider unavailable", { status: response.status, attempt });
      if (response.status < 500) break;
    } catch (error) {
      // Keep addresses and other personal information out of diagnostic logs.
      console.warn("EK address provider request failed", { attempt, kind: error instanceof Error ? error.name : "unknown" });
    }
  }
  return { status: "unavailable" as const, suggestions: [] as EkAddressSuggestion[] };
}