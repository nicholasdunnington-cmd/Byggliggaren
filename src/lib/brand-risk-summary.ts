/** Browser-safe: sammanräkning av varumärkesrisk per sajt (grön/gul/röd) och senaste kontroll sparad i webbläsaren. */
export type RiskSeverity = "red" | "yellow" | "green";
export type RiskCounts = Record<RiskSeverity, number>;

/** Beslut är sajtbundna och använder samma stabila nyckel som skannerns grupper. */
export function riskAcceptanceId(site: string, key: string): string {
  return JSON.stringify([site, key]);
}

export function openRiskGroups<T extends { key: string }>(site: string, groups: T[], accepted: readonly string[]): T[] {
  const ids = new Set(accepted);
  return groups.filter((g) => !ids.has(riskAcceptanceId(site, g.key)));
}

export function countBySeverity(groups: { severity: RiskSeverity }[]): RiskCounts {
  const counts: RiskCounts = { red: 0, yellow: 0, green: 0 };
  for (const g of groups) counts[g.severity] += 1;
  return counts;
}

/** En enda röd punkt räcker för att sajten ska ligga utanför gränserna; gula ska granskas men är inte överträdelser. */
export function siteVerdict(counts: RiskCounts): { severity: RiskSeverity; label: string } {
  if (counts.red > 0) return { severity: "red", label: "Utanför gränserna" };
  if (counts.yellow > 0) return { severity: "yellow", label: "Bör granskas" };
  return { severity: "green", label: "Inom gränserna" };
}

const KEY = "admin:brand-risk:v1";
export function loadBrandRiskResults(): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
export function saveBrandRiskResults(results: Record<string, unknown>) {
  try { window.localStorage.setItem(KEY, JSON.stringify(results)); } catch { /* fullt eller avstängt lagringsutrymme: resultatet visas ändå */ }
}
