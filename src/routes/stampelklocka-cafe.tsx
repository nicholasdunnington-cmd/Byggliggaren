import { createFileRoute, redirect } from "@tanstack/react-router";
import { requireRestaurantPage } from "@/lib/restaurant-page-access";
// Old address of the stämpelklocka page; kept as a permanent redirect so earned rankings follow.
export const Route = createFileRoute("/stampelklocka-cafe")({
  beforeLoad: () => {
    requireRestaurantPage();
    throw redirect({ href: "/stampelklocka-restaurang", statusCode: 301 });
  },
});
