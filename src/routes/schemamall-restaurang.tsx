import { createFileRoute } from "@tanstack/react-router";
import { RestaurantTopicPage, restaurantTopicHead } from "@/components/personalloggen/RestaurantTopicPage";
import { requireRestaurantPage } from "@/lib/restaurant-page-access";
export const Route = createFileRoute("/schemamall-restaurang")({
  beforeLoad: () => requireRestaurantPage(),
  head: () => restaurantTopicHead("template"),
  component: () => <RestaurantTopicPage topic="template" />,
});
