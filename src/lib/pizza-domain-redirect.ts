/** Retired marketing domains. Keep operational endpoints on their original origin. */
export function pizzaDomainRedirect(url: URL, method: string): string | null {
  if (!["pizzaregistret.se", "www.pizzaregistret.se", "pizzeriaregistret.se", "www.pizzeriaregistret.se"].includes(url.hostname.toLowerCase())) return null;
  if (method !== "GET" && method !== "HEAD") return null;
  if (["/api", "/_serverFn", "/lovable", "/email", "/unsubscribe"].some(prefix => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`))) return null;
  return `https://restaurangboken.se${url.pathname}${url.search}`;
}