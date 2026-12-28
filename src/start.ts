import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { pizzaDomainRedirect } from "./lib/pizza-domain-redirect";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const CANONICAL_HOST = "byggliggaren.com";
const REDIRECT_HOSTS = new Set([
  "personalliggare.io",
  "www.personalliggare.io",
  "www.byggliggaren.com",
]);

const canonicalHostMiddleware = createMiddleware().server(async ({ next, request }) => {
  try {
    const url = new URL(request.url);
    // Let Lovable email/webhook routes through untouched (no host redirects)
    if (url.pathname.startsWith("/lovable/") || url.pathname.startsWith("/email/unsubscribe")) {
      return next();
    }
    const pizzaTarget = pizzaDomainRedirect(url, request.method);
    if (pizzaTarget) {
      return new Response(null, {
        status: 301,
        headers: { location: pizzaTarget, "cache-control": "public, max-age=3600" },
      });
    }
    if (REDIRECT_HOSTS.has(url.hostname.toLowerCase())) {
      return new Response(null, {
        status: 301,
        headers: {
          location: `https://${CANONICAL_HOST}${url.pathname}${url.search}`,
          "cache-control": "public, max-age=3600",
        },
      });
    }
  } catch {
    // fall through to next()
  }
  return next();
});

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  try {
    return await next();
  } catch (error) {
    // Navigating away during a request closes the browser connection. This is
    // not an application failure and should not replace the page with a 500.
    const failure = error as { code?: string; message?: string; cause?: { code?: string; message?: string } } | null;
    const code = failure?.code ?? failure?.cause?.code;
    const message = failure?.message ?? failure?.cause?.message ?? "";
    if (code === "ECONNRESET" || code === "ABORT_ERR" || /^aborted$/i.test(message)) {
      return new Response(null, { status: 499 });
    }
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    const errHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
    return new Response(renderErrorPage(/restaurangboken\.se/i.test(errHost) ? "personalloggen" : /pizza(ria)?registret\.se/i.test(errHost) ? "pizza" : "byggliggaren"), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Publika marknadssidor ser likadana ut för alla besökare (inloggning sker i
// webbläsaren), så de får cachas vid kanten i 5 min och serveras direkt
// medan en ny version hämtas i bakgrunden. Privata delar cachas aldrig.
const PRIVATE_PREFIXES = ["/api", "/admin", "/projekt", "/projects", "/checkin", "/dokument", "/login", "/kontroll", "/skv", "/kvitton", "/telefonbok", "/email", "/unsubscribe", "/lovable", "/_serverFn", "/jobb", "/a", "/logga-in"];
const edgeCacheMiddleware = createMiddleware().server(async ({ next, request }) => {
  const result = await next();
  try {
    if (request.method !== "GET") return result;
    const url = new URL(request.url);
    if (url.search) return result;
    // Pizza- och Restaurangboken-domänerna cachas aldrig delat, så deras sidor aldrig kan visas på byggliggaren.com.
    if (/pizza(ria)?registret\.se|restaurangboken\.se/i.test(url.hostname)) return result;
    if (PRIVATE_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(p + "/"))) return result;
    const res = ((result as { response?: Response }).response ?? result) as Response;
    if (res.status !== 200 || !(res.headers.get("content-type") ?? "").includes("text/html")) return result;
    res.headers.set("cache-control", "public, max-age=0, s-maxage=300, stale-while-revalidate=86400");
    res.headers.set("cdn-cache-control", "public, max-age=300, stale-while-revalidate=86400");
    res.headers.append("vary", "host");
  } catch {
    // headers kan vara låsta – då lämnas svaret orört
  }
  return result;
});

export const startInstance = createStart(() => ({
  requestMiddleware: [canonicalHostMiddleware, edgeCacheMiddleware, errorMiddleware],
  functionMiddleware: [attachSupabaseAuth],
}));
