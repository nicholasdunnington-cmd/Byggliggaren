import { createFileRoute } from "@tanstack/react-router";
import { RestaurantTopicPage, restaurantTopicHead } from "@/components/personalloggen/RestaurantTopicPage";
import { requireRestaurantPage } from "@/lib/restaurant-page-access";
export const Route = createFileRoute("/personalliggare-app-restaurang")({
  beforeLoad: () => requireRestaurantPage(),
  head: () => restaurantTopicHead("app"),
  component: () => <RestaurantTopicPage topic="app" />,
});
