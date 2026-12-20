const BASE = "https://apiafr.scb.se/v1";
const cache = new Map<string, { at: number; value: unknown[] }>();
/** SCB allows five calls a second for the whole service; each search reserves its own second. */
let nextSlot = 0;

/** Raw register answers for the given names, or null when the register cannot be reached right now. */
export async function searchBrfRegister(names: string[]): Promise<unknown[] | null> {
  const key = process.env["SCB_AFR_API_KEY"];
  if (!key || names.length === 0 || names.length > 5) return null;
  const cacheKey = names.join("|").toLocaleLowerCase("sv-SE");
  const now = Date.now();
  const hit = cache.get(cacheKey);
  if (hit && now - hit.at < 10 * 60_000) return hit.value;
  const wait = Math.max(0, nextSlot - now);
  if (wait > 3000) return null;
  nextSlot = Math.max(now, nextSlot) + 1100;
  if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
  const answers = await Promise.all(names.map(async name => {
    try {
      const res = await fetch(`${BASE}/juridiskaenheter/namn/${encodeURIComponent(name)}?limit=50`, { headers: { "X-API-Key": key, Accept: "application/json" }, redirect: "manual", signal: AbortSignal.timeout(8000) });
      if (res.status === 404) return {};
      return res.ok ? await res.json() as unknown : null;
    } catch { return null; }
  }));
  const value = answers.filter(answer => answer != null);
  if (value.length === 0) return null;
  // Ofullständiga svar sparas inte, så att nästa sökning får försöka igen.
  if (value.length === answers.length) { if (cache.size > 300) cache.clear(); cache.set(cacheKey, { at: now, value }); }
  return value;
}
