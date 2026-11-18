// Anrop till Apify via Lovables connector-gateway. Endast server.
const GATEWAY_URL = "https://connector-gateway.lovable.dev/apify";
export const GOOGLE_MAPS_ACTOR = "compass~crawler-google-places";

function headers() {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const apifyKey = process.env.APIFY_API_KEY;
  if (!lovableKey) throw new Error("LOVABLE_API_KEY saknas");
  if (!apifyKey) throw new Error("Apify är inte kopplat (APIFY_API_KEY saknas)");
  return { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": apifyKey, "Content-Type": "application/json" };
}

async function apify<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${GATEWAY_URL}${path}`, { ...init, headers: { ...headers(), ...(init?.headers ?? {}) } });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Apify request failed [${res.status}] ${path}: ${body}`);
    throw new Error(`Apify svarade ${res.status}: ${body.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

export type ApifyRun = { id: string; status: string; defaultDatasetId: string; usageTotalUsd?: number; statusMessage?: string };

export async function startActorRun(input: unknown, opts: { maxItems: number; maxTotalChargeUsd: number }) {
  const q = new URLSearchParams({ maxItems: String(opts.maxItems), maxTotalChargeUsd: String(opts.maxTotalChargeUsd) });
  const res = await apify<{ data: ApifyRun }>(`/acts/${GOOGLE_MAPS_ACTOR}/runs?${q}`, { method: "POST", body: JSON.stringify(input) });
  return res.data;
}

export async function getRun(runId: string) {
  const res = await apify<{ data: ApifyRun }>(`/actor-runs/${encodeURIComponent(runId)}`);
  return res.data;
}

export async function getDatasetItems<T>(datasetId: string, limit = 2000): Promise<T[]> {
  const fields = "placeId,title,categoryName,address,city,phone,website,emails,totalScore,reviewsCount,url,searchString,permanentlyClosed";
  return apify<T[]>(`/datasets/${encodeURIComponent(datasetId)}/items?clean=true&limit=${limit}&fields=${fields}`);
}

export const GOOGLE_SEARCH_ACTOR = "apify~google-search-scraper";

/** Startar valfri actor med hårt kostnadstak (Apify kräver minst 0,50 USD). */
export async function startActor(actor: string, input: unknown, opts: { maxTotalChargeUsd: number; maxItems?: number }) {
  const q = new URLSearchParams({ maxTotalChargeUsd: String(Math.max(0.5, opts.maxTotalChargeUsd)) });
  if (opts.maxItems) q.set("maxItems", String(opts.maxItems));
  const res = await apify<{ data: ApifyRun }>(`/acts/${actor}/runs?${q}`, { method: "POST", body: JSON.stringify(input) });
  return res.data;
}

export async function getDatasetItemsWithFields<T>(datasetId: string, fields: string, limit = 500): Promise<T[]> {
  return apify<T[]>(`/datasets/${encodeURIComponent(datasetId)}/items?clean=true&limit=${limit}&fields=${encodeURIComponent(fields)}`);
}
