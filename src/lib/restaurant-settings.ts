export function schedulingEnabled(project: { site_brand?: string; scheduling_enabled?: boolean | null } | null | undefined) {
  return project?.site_brand === "personalloggen" && project.scheduling_enabled !== false;
}

export function restaurantCompanyId(companies: { id: string; org_nr?: string | null; name: string }[], project: { org_nr?: string | null; huvudentreprenor?: string | null }) {
  return companies.find((c) => project.org_nr?.trim() && c.org_nr?.trim() === project.org_nr.trim())?.id
    ?? companies.find((c) => c.name === project.huvudentreprenor)?.id
    ?? companies[0]?.id;
}