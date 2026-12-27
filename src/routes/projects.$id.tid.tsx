import { createFileRoute } from "@tanstack/react-router";
import { RestaurantSectionMenu } from "@/components/personalloggen/RestaurantSectionMenu";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { ConstructionSectionMenu } from "@/components/ConstructionProjectMenu";
import { getSiteBrand } from "@/lib/site-brand";

export const Route = createFileRoute("/projects/$id/tid")({
  head: () => getSiteBrand() === "byggliggaren" ? { meta: [
    { title: "Tid & liggare – Byggliggaren" }, { name: "description", content: "Projektets historik, arbetade timmar och inspektion." },
    { property: "og:title", content: "Tid & liggare – Byggliggaren" }, { property: "og:description", content: "Välj historik, arbetade timmar eller inspektion." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] } : restaurantPageHead("Tid & liggare", "Välj arbetade timmar, stämplingar eller kontrollbesök för verksamheten."),
  component: TimeMenu,
});

function TimeMenu() {
  const { id } = Route.useParams();
  if (getSiteBrand() === "byggliggaren") return <ConstructionSectionMenu id={id} section="time" />;
  return <RestaurantSectionMenu id={id} section="time" />;
}