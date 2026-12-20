import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ekAddressSearchInput, ekAddressSuggestions, type EkAddressSuggestion } from "./ek-address";

export const searchEkAddresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(ekAddressSearchInput)
  .handler(async ({ data }) => {
    // Photon allows occasional searches; never send customer details or use Nominatim autocomplete.
    const url = new URL("https://photon.komoot.io/api/");
    url.search = new URLSearchParams({ q: data.query, countrycode: "SE", limit: "10" }).toString();
    try {
      const res = await fetch(url, { headers: { "Accept": "application/json", "Accept-Language": "sv" }, signal: AbortSignal.timeout(6000) });
      if (!res.ok) return { status: "unavailable" as const, suggestions: [] as EkAddressSuggestion[] };
      return { status: "ok" as const, suggestions: ekAddressSuggestions(await res.json()) };
    } catch {
      return { status: "unavailable" as const, suggestions: [] as EkAddressSuggestion[] };
    }
  });