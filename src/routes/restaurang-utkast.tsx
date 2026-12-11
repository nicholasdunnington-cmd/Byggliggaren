import { createFileRoute } from "@tanstack/react-router";
import { RestaurantLandingDraft } from "@/components/personalloggen/RestaurantLandingDraft";
import { requireRestaurantPage } from "@/lib/restaurant-page-access";

// Utkast av Restaurangbokens nya startsida. Ligger utanför sökmotorer, menyer och
// sitemap tills Nicholas godkänt den och den ersätter "/".
export const Route = createFileRoute("/restaurang-utkast")({
  beforeLoad: () => requireRestaurantPage(),
  head: () => ({
    meta: [
      { title: "Utkast: ny startsida | Restaurangboken" },
      { name: "description", content: "Internt utkast av Restaurangbokens nya startsida." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Utkast: ny startsida | Restaurangboken" },
      { property: "og:description", content: "Internt utkast av Restaurangbokens nya startsida." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RestaurantLandingDraft,
});
