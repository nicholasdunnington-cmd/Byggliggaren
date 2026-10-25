import { lazyRouteComponent } from "@tanstack/react-router";
import type { SiteBrand } from "@/lib/site-brand";

// Preload the selected component during the loader so SSR and hydration render
// the existing complete page without a new loading screen.
export const LANDING_COMPONENTS = {
  byggliggaren: lazyRouteComponent(() => import("@/components/ConstructionLanding"), "ConstructionLanding"),
  pizza: lazyRouteComponent(() => import("@/components/pizza/PizzaLanding"), "PizzaLanding"),
  personalloggen: lazyRouteComponent(() => import("@/components/personalloggen/LoggenLanding"), "LoggenLanding"),
};

export async function preloadLanding(brand: SiteBrand) {
  await LANDING_COMPONENTS[brand].preload?.();
}
