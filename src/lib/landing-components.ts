import { preloadableLazy } from "@/lib/preloadable-lazy";
import type { SiteBrand } from "@/lib/site-brand";

// Preload the selected component during the loader so SSR and hydration render
// the existing complete page without a new loading screen.
export const LANDING_COMPONENTS = {
  byggliggaren: preloadableLazy(() => import("@/components/ConstructionLanding").then((m) => ({ default: m.ConstructionLanding }))),
  pizza: preloadableLazy(() => import("@/components/pizza/PizzaLanding").then((m) => ({ default: m.PizzaLanding }))),
  personalloggen: preloadableLazy(() => import("@/components/personalloggen/LoggenLanding").then((m) => ({ default: m.LoggenLanding }))),
};

export async function preloadLanding(brand: SiteBrand) {
  await LANDING_COMPONENTS[brand].preload?.();
}
