export type AppWorksite = { token: string; projectId: string; employeeId: string };
const KEY = "bl-native-active-worksite";
export function sameWorkerIdentity(a: string | null, b: string | null) {
  const left = (a ?? "").replace(/\D/g, "");
  const right = (b ?? "").replace(/\D/g, "");
  return [10, 12].includes(left.length) && left === right;
}
export function readAppWorksite(): AppWorksite | null {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!v || typeof v !== "object") return null;
    const row = v as Record<string, unknown>;
    if (typeof row['token'] !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(row['token']) || typeof row['projectId'] !== "string" || typeof row['employeeId'] !== "string") return null;
    return { token: row['token'], projectId: row['projectId'], employeeId: row['employeeId'] };
  } catch { return null; }
}
export function rememberAppWorksite(site: AppWorksite | null) {
  try { if (site) localStorage.setItem(KEY, JSON.stringify(site)); else localStorage.removeItem(KEY); } catch { /* private mode */ }
}