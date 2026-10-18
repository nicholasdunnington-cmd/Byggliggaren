import type { SiteBrand } from "./site-brand";

export function emailLoginRedirect(origin: string, brand: SiteBrand, wantsFortnox: boolean): string {
  if (wantsFortnox) return `${origin}/login?next=fortnox`;
  // The restaurant callback must hydrate the session before opening protected pages.
  return `${origin}${brand === "personalloggen" ? "/login" : "/projekt"}`;
}

export function restaurantLinkError(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (!params.has("error") && !params.has("error_code")) return null;
  return "Inloggningslänken är ogiltig eller har redan använts. Begär en ny länk nedan och öppna det senaste mejlet.";
}