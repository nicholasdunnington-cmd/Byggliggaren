export type AppProjectRole = "builder" | "contractor";
export function canPreregisterAppWorker(role: AppProjectRole) { return role === "contractor"; }
export function scopedCompanyIds(companies: { id: string; org_nr: string | null }[], selectedId: string): string[] {
  const number = companies.find(c => c.id === selectedId)?.org_nr?.replace(/\D/g, "");
  if (!number || number.length !== 10) return [];
  return companies.filter(c => c.org_nr?.replace(/\D/g, "") === number).map(c => c.id);
}