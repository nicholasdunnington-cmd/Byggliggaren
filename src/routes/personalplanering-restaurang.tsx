import { createFileRoute } from "@tanstack/react-router";
import { RestaurantTopicPage, restaurantTopicHead } from "@/components/personalloggen/RestaurantTopicPage";
import { requireRestaurantPage } from "@/lib/restaurant-page-access";
export const Route = createFileRoute("/personalplanering-restaurang")({
  beforeLoad: () => requireRestaurantPage(),
  head: () => restaurantTopicHead("planning"),
  component: () => <RestaurantTopicPage topic="planning" />,
});
