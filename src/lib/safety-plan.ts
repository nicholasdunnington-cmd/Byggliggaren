export function requiresSafetyPlan(project: { site_brand?: string; documents_addon_active?: boolean; safety_plan_required?: boolean }) {
  return project.site_brand === "byggliggaren" && project.documents_addon_active === true && project.safety_plan_required === true;
}

export function matchesPlanChallenge(challenge: { employeeId?: string; version?: string; expires?: number }, employeeId: string, version: string, now: number) {
  return challenge.employeeId === employeeId && challenge.version === version && typeof challenge.expires === "number" && challenge.expires > now;
}