import { createFileRoute } from "@tanstack/react-router";
import { RestaurantSectionMenu } from "@/components/personalloggen/RestaurantSectionMenu";
import { restaurantPageHead } from "@/lib/restaurant-settings";

export const Route = createFileRoute("/projects/$id/tid")({
  head: () => restaurantPageHead("Tid & liggare", "Välj arbetade timmar, stämplingar eller kontrollbesök för verksamheten."),
  component: TimeMenu,
});

function TimeMenu() {
  const { id } = Route.useParams();
  return <RestaurantSectionMenu id={id} section="time" />;
}