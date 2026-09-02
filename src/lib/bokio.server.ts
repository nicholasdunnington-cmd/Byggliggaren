// Server-only Bokio helpers: OAuth token storage/refresh (med roterande refresh-token)
// och Company API-åtkomst. Speglar fortnox.server.ts.
const AUTH_URL = "https://api.bokio.se/v1/authorize";
const TOKEN_URL = "https://api.bokio.se/v1/token";
const API_BASE = "https://api.bokio.se/v1";

export const BOKIO_SCOPES = [
  "customers:read",
  "customers:write",
  "invoices:read",
  "invoices:write",
  "journal-entries:write",
  "company-information:read",
  "chart-of-accounts:read",
].join(" ");

export function bokioRedirectUri() {
  return process.env["BOKIO_REDIRECT_URI"] || "https://byggliggaren.com/api/public/bokio/callback";
}

function credentials() {
  const clientId = process.env["BOKIO_CLIENT_ID"];
  const clientSecret = process.env["BOKIO_CLIENT_SECRET"];
  if (!clientId || !clientSecret) throw new Error("Bokio är inte konfigurerat (saknar klientuppgifter).");
  return { clientId, clientSecret };
}

export function buildAuthorizeUrl(state: string) {
  const { clientId } = credentials();
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: bokioRedirectUri(),
    scope: BOKIO_SCOPES,
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type?: string;
  scope?: string;
  tenant_id?: string;
  tenant_type?: string;
};

async function tokenRequest(body: URLSearchParams): Promise<TokenResponse> {
  const { clientId, clientSecret } = credentials();
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const text = await res.text();
  if (!res.ok) {
    console.error("[Bokio] token error", res.status, text);
    throw new Error("Kunde inte hämta åtkomst från Bokio. Försök koppla om kontot.");
  }
  return JSON.parse(text) as TokenResponse;
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function storeTokens(userId: string, t: TokenResponse) {
  if (!t.tenant_id) throw new Error("Bokio returnerade inget företagsid (tenant_id).");
  const db = await admin();
  const { error } = await db.from("bokio_connections").upsert(
    {
      user_id: userId,
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      tenant_id: t.tenant_id,
      expires_at: new Date(Date.now() + (t.expires_in ?? 3600) * 1000).toISOString(),
      scopes: t.scope ?? BOKIO_SCOPES,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(error.message);
}

export async function exchangeCode(userId: string, code: string) {
  const t = await tokenRequest(
    new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: bokioRedirectUri(),
    }),
  );
  await storeTokens(userId, t);
}

export async function getConnection(userId: string) {
  const db = await admin();
  const { data, error } = await db
    .from("bokio_connections")
    .select("user_id, tenant_id, expires_at, scopes, created_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function disconnect(userId: string) {
  const db = await admin();
  await db.from("bokio_connections").delete().eq("user_id", userId);
}

/** Returns a valid access token + tenant_id, refreshing (med rotation) när det behövs. */
async function access(userId: string): Promise<{ token: string; tenantId: string }> {
  const db = await admin();
  const { data, error } = await db
    .from("bokio_connections")
    .select("access_token, refresh_token, tenant_id, expires_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Bokio är inte kopplat för det här kontot.");

  const expiresAt = new Date(data.expires_at).getTime();
  if (expiresAt - Date.now() > 60_000) {
    return { token: data.access_token, tenantId: data.tenant_id };
  }

  const t = await tokenRequest(
    new URLSearchParams({ grant_type: "refresh_token", refresh_token: data.refresh_token }),
  );
  if (!t.tenant_id) throw new Error("Bokio returnerade inget företagsid vid tokenförnyelse.");
  await storeTokens(userId, t);
  return { token: t.access_token, tenantId: t.tenant_id };
}

export async function bokioFetch<T>(
  userId: string,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const { token, tenantId } = await access(userId);
  const url = path.startsWith("http") ? path : `${API_BASE}/companies/${tenantId}${path}`;
  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error("[Bokio] api error", init.method ?? "GET", path, res.status, text);
    let message = `Bokio svarade med fel (${res.status}).`;
    try {
      const parsed = JSON.parse(text);
      const info = parsed?.message ?? parsed?.error ?? parsed?.title;
      if (typeof info === "string") message = `Bokio: ${info}`;
      else if (info?.message) message = `Bokio: ${info.message}`;
    } catch {
      /* keep default message */
    }
    throw new Error(message);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

/** Returnerar rådatat för en list-resurs och normaliserar till en array. */
export async function bokioFetchAll<T = Record<string, unknown>>(
  userId: string,
  path: string,
  listKey = "data",
): Promise<T[]> {
  const res = await bokioFetch<Record<string, unknown>>(userId, path);
  const candidate = (res as Record<string, unknown>)[listKey];
  if (Array.isArray(candidate)) return candidate as T[];
  // Fallback: hela svaren om det är en array, annars tomt.
  if (Array.isArray(res)) return res as T[];
  return [];
}
