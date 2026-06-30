import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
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

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

export const startInstance = createStart(() => ({
  requestMiddleware: [canonicalHostMiddleware, errorMiddleware],
  functionMiddleware: [attachSupabaseAuth],
}));
