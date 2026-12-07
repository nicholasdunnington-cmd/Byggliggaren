/**
 * Browser-safe: arbetarens egna uppgifter sparade i telefonens krypterade nyckelförvar (endast appskalet).
 * Uppgifterna lämnar aldrig telefonen härifrån; de fyller bara i registreringen på nästa arbetsplats.
 */
import { nativePlugin } from "./native-bridge";

export type WorkerProfile = { name: string; personalNumber: string; phone: string; role: string; companyName: string; companyOrgNr: string };

const STORAGE_PLUGIN = "SecureStoragePlugin";
const STORAGE_KEY = "bl-worker-profile-v1";
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Tolkar sparad profil; trasigt innehåll eller profil utan namn räknas som ingen profil. */
export function parseWorkerProfile(raw: unknown): WorkerProfile | null {
  if (typeof raw !== "string" || !raw) return null;
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return null; }
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const profile: WorkerProfile = {
    name: text(v["name"], 120), personalNumber: text(v["personalNumber"], 20), phone: text(v["phone"], 30),
    role: text(v["role"], 120), companyName: text(v["companyName"], 160), companyOrgNr: text(v["companyOrgNr"], 20),
  };
  return profile.name ? profile : null;
}

/** Företaget på den nya arbetsplatsen som bär samma namn som i profilen, annars null (då fylls "nytt företag" i). */
export function matchProfileCompany(profile: WorkerProfile, companies: Array<{ id: string; name: string }>): string | null {
  const wanted = profile.companyName.toLocaleLowerCase("sv").replace(/\s+/g, " ").trim();
  if (!wanted) return null;
  return companies.find((c) => c.name.toLocaleLowerCase("sv").replace(/\s+/g, " ").trim() === wanted)?.id ?? null;
}

export const workerProfileAvailable = () => nativePlugin(STORAGE_PLUGIN) !== null;

export async function loadWorkerProfile(): Promise<WorkerProfile | null> {
  const store = nativePlugin(STORAGE_PLUGIN);
  if (!store) return null;
  try {
    const result = await store.call("get", { key: STORAGE_KEY }) as { value?: unknown } | null;
    return parseWorkerProfile(result?.value);
  } catch { return null; } // nyckeln finns inte ännu
}

export async function saveWorkerProfile(profile: WorkerProfile): Promise<boolean> {
  const store = nativePlugin(STORAGE_PLUGIN);
  if (!store || !profile.name.trim()) return false;
  try { await store.call("set", { key: STORAGE_KEY, value: JSON.stringify(profile) }); return true; } catch { return false; }
}

export async function clearWorkerProfile(): Promise<void> {
  try { await nativePlugin(STORAGE_PLUGIN)?.call("remove", { key: STORAGE_KEY }); } catch { /* fanns inte */ }
}
