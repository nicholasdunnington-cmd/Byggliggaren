import { createFileRoute } from "@tanstack/react-router";
import { RestaurantSectionMenu } from "@/components/personalloggen/RestaurantSectionMenu";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { ConstructionSectionMenu } from "@/components/ConstructionProjectMenu";
import { getSiteBrand } from "@/lib/site-brand";

export const Route = createFileRoute("/projects/$id/installningar")({
  head: () => getSiteBrand() === "byggliggaren" ? { meta: [
    { title: "Inställningar – Byggliggaren" }, { name: "description", content: "Projektets stämpelklocka, integrationer, behörigheter och abonnemangsstatus." },
    { property: "og:title", content: "Inställningar – Byggliggaren" }, { property: "og:description", content: "Välj regler, integrationer, behörigheter eller projektstatus." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] } : restaurantPageHead("Inställningar", "Välj verksamhetsuppgifter, funktioner, utcheckningsregler, behörigheter eller status."),
  component: SettingsMenu,
});

function SettingsMenu() {
  const { id } = Route.useParams();
  if (getSiteBrand() === "byggliggaren") return <ConstructionSectionMenu id={id} section="settings" />;
  return <RestaurantSectionMenu id={id} section="settings" />;
}