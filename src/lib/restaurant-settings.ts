export function schedulingEnabled(project: { site_brand?: string; scheduling_enabled?: boolean | null } | null | undefined) {
  return project?.site_brand === "personalloggen" && project.scheduling_enabled !== false;
}

export function restaurantPageHead(page: string, description: string) {
  const title = `${page} – Restaurangboken`;
  return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] };
}

export function canNotifyRestaurantShift(project: { site_brand?: string; scheduling_enabled?: boolean | null } | null | undefined, published: boolean, manager: boolean) {
  return schedulingEnabled(project) && published && manager;
}

export function restaurantCompanyId(companies: { id: string; org_nr?: string | null; name: string }[], project: { org_nr?: string | null; huvudentreprenor?: string | null }) {
  return companies.find((c) => project.org_nr?.trim() && c.org_nr?.trim() === project.org_nr.trim())?.id
    ?? companies.find((c) => c.name === project.huvudentreprenor)?.id
    ?? companies[0]?.id;
}