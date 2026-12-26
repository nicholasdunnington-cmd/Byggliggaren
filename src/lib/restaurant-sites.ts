// Restaurangboken: ett abonnemang (849 kr/mån) gäller ett verksamhetsställe (Nicholas 2026-12-26).
// Nya ställen skapas som egna verksamheter med egen provmånad; databasen vägrar nya kopplade ställen.
// Grupperingen finns kvar för äldre rader som redan är kopplade till en huvudverksamhet.

export const RESTAURANT_SITES_PER_SUBSCRIPTION = 1;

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

/** Högsta antal extra ställen i formuläret: inga, eftersom varje ställe har eget abonnemang. */
export function maxExtraSites(attachTo: { free: number } | null): number {
  if (!attachTo) return RESTAURANT_SITES_PER_SUBSCRIPTION - 1;
  return Math.max(0, attachTo.free - 1);
}

type GroupRow = { id: string; parent_project_id?: string | null };

/**
 * En rad per abonnemang: extra verksamhetsställen samlas under sin huvudverksamhet.
 * Ett ställe vars huvudverksamhet inte finns i listan visas som egen rad, så inget försvinner.
 */
export function groupSites<T extends GroupRow>(rows: T[]): (T & { sites: T[] })[] {
  const ids = new Set(rows.map((r) => r.id));
  const isGrouped = (r: T) => !!r.parent_project_id && ids.has(r.parent_project_id);
  const children = new Map<string, T[]>();
  for (const r of rows) {
    if (!isGrouped(r)) continue;
    const list = children.get(r.parent_project_id!) ?? [];
    list.push(r);
    children.set(r.parent_project_id!, list);
  }
  return rows.filter((r) => !isGrouped(r)).map((r) => ({ ...r, sites: children.get(r.id) ?? [] }));
}

/** Alla ställen i samma abonnemang som `id`, huvudverksamheten först. */
export function siteGroupOf<T extends GroupRow>(rows: T[], id: string): T[] {
  const self = rows.find((r) => r.id === id);
  if (!self) return [];
  const root = (self.parent_project_id && rows.find((r) => r.id === self.parent_project_id)) || self;
  return [root, ...rows.filter((r) => r.parent_project_id === root.id)];
}

/** Antal verksamhetsställen som text, t.ex. "3 verksamhetsställen". */
export function sitesLabel(count: number): string {
  return count === 1 ? "1 verksamhetsställe" : `${count} verksamhetsställen`;
}
