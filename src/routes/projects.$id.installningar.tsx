import { createFileRoute } from "@tanstack/react-router";
import { RestaurantSectionMenu } from "@/components/personalloggen/RestaurantSectionMenu";
import { restaurantPageHead } from "@/lib/restaurant-settings";

export const Route = createFileRoute("/projects/$id/installningar")({
  head: () => restaurantPageHead("Inställningar", "Välj verksamhetsuppgifter, funktioner, utcheckningsregler, behörigheter eller status."),
  component: SettingsMenu,
});

function SettingsMenu() {
  const { id } = Route.useParams();
  return <RestaurantSectionMenu id={id} section="settings" />;
}