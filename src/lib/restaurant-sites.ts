// Restaurangboken: ett abonnemang (849 kr/mån) täcker upp till tre verksamhetsställen.
// Ställe 2 och 3 kopplas till huvudverksamheten och följer dess aktivering.
// Databasen upprätthåller samma gräns, så detta är bara för formulär och texter.

export const RESTAURANT_SITES_PER_SUBSCRIPTION = 3;

type SiteRow = { id: string; name: string; owner_id: string | null; parent_project_id?: string | null; site_brand?: string | null };

/** Hur många fler ställen som får plats i ett abonnemang (huvudverksamheten räknas som ett). */
export function freeSiteSlots(parentId: string, projects: SiteRow[]): number {
  const children = projects.filter((p) => p.parent_project_id === parentId).length;
  return Math.max(0, RESTAURANT_SITES_PER_SUBSCRIPTION - 1 - children);
}

/** Egna huvudverksamheter som fortfarande har plats för fler verksamhetsställen. */
export function subscriptionsWithFreeSlots(projects: SiteRow[], ownerId: string) {
  return projects
    .filter((p) => p.owner_id === ownerId && !p.parent_project_id && (p.site_brand ?? "personalloggen") === "personalloggen")
    .map((p) => ({ id: p.id, name: p.name, free: freeSiteSlots(p.id, projects) }))
    .filter((p) => p.free > 0);
}

/** Högsta antal extra ställen i formuläret: två för ett nytt abonnemang, annars det som återstår minus det nya stället. */
export function maxExtraSites(attachTo: { free: number } | null): number {
  if (!attachTo) return RESTAURANT_SITES_PER_SUBSCRIPTION - 1;
  return Math.max(0, attachTo.free - 1);
}
