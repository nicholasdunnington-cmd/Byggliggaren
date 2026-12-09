import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { appleAppIdForHost, appleAppSiteAssociation } from "@/lib/app-links";

// Apples intyg om att appen får öppna incheckningslänken och inloggningslänken på byggliggaren.com.
// Varje adress intygar bara sin egen app (Byggliggaren eller Restaurangboken); pizzasajterna får 404 och berörs inte.
export const Route = createFileRoute("/.well-known/apple-app-site-association")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").split(",")[0] ?? "";
        const appId = appleAppIdForHost(host);
        if (!appId) return new Response("Not found", { status: 404 });
        return new Response(JSON.stringify(appleAppSiteAssociation(appId)), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600", Vary: "Host" },
        });
      },
    },
  },
});
