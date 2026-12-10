import { createFileRoute, notFound } from "@tanstack/react-router";
import { ConstructionLandingDraft } from "@/components/ConstructionLandingDraft";
import { getSiteBrand } from "@/lib/site-brand";

// Utkast av Byggliggarens nya startsida. Ligger utanför sökmotorer och menyer
// tills Nicholas godkänt den och den ersätter "/".
export const Route = createFileRoute("/startsida-utkast")({
  loader: () => {
    if (getSiteBrand() !== "byggliggaren") throw notFound();
    return null;
  },
  head: () => ({
    meta: [
      { title: "Utkast: ny startsida | Byggliggaren" },
      { name: "description", content: "Internt utkast av Byggliggarens nya startsida." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Utkast: ny startsida | Byggliggaren" },
      { property: "og:description", content: "Internt utkast av Byggliggarens nya startsida." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConstructionLandingDraft,
});
