import { gtagEvent } from "@/lib/gtag";

export type RestaurantCtaKind = "signup" | "pricing" | "contact" | "how_it_works";

/** Click measurement for Restaurangboken's public pages; gtagEvent only sends after cookie consent. */
export function trackRestaurantCta(kind: RestaurantCtaKind, placement: string) {
  void gtagEvent("cta_click", { cta_kind: kind, cta_placement: placement, site: "restaurangboken" });
}
