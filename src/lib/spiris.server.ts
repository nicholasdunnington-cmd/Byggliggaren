// Server-only Spiris (Visma eAccounting) helpers: OAuth token storage/refresh och API-åtkomst.
// Speglar bokio.server.ts. Dokumentation: https://developer.vismaonline.com/docs/spiris-eaccounting-api-documentation
function sandbox() {
  return process.env["SPIRIS_SANDBOX"] === "true";
}
function identityBase() {
  return sandbox() ? "https://identity-sandbox.test.vismaonline.com" : "https://identity.vismaonline.com";
}
function apiBase() {
  return sandbox()
    ? "https://eaccountingapi-sandbox.test.vismaonline.com/v2"
    : "https://eaccountingapi.vismaonline.com/v2";
}

export const SPIRIS_SCOPES = "ea:api offline_access ea:sales ea:accounting";

export function spirisRedirectUri() {
  return process.env["SPIRIS_REDIRECT_URI"] || "https://byggliggaren.com/api/public/spiris/callback";
}

function credentials() {
  const clientId = process.env["SPIRIS_CLIENT_ID"];
  const clientSecret = process.env["SPIRIS_CLIENT_SECRET"];
  if (!clientId || !clientSecret) throw new Error("Spiris är inte konfigurerat (saknar klientuppgifter).");
  return { clientId, clientSecret };
}

export function buildAuthorizeUrl(state: string) {
  const { clientId } = credentials();
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: spirisRedirectUri(),
    scope: SPIRIS_SCOPES,
    state,
    prompt: "select_account",
  });
  return `${identityBase()}/connect/authorize?${params.toString()}`;
}

type TokenResponse = { access_token: string; refresh_token: string; expires_in: number; scope?: string };

async function tokenRequest(body: URLSearchParams): Promise<TokenResponse> {
  const { clientId, clientSecret } = credentials();
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${identityBase()}/connect/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const text = await res.text();
  if (!res.ok) {
    console.error("[Spiris] token error", res.status, text);
    throw new Error("Kunde inte hämta åtkomst från Spiris. Försök koppla om kontot.");
  }
  return JSON.parse(text) as TokenResponse;
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function storeTokens(userId: string, t: TokenResponse) {
  const db = await admin();
  const { error } = await db.from("spiris_connections").upsert(
    {
      user_id: userId,
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      expires_at: new Date(Date.now() + (t.expires_in ?? 3600) * 1000).toISOString(),
      scopes: t.scope ?? SPIRIS_SCOPES,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(error.message);
}

export async function exchangeCode(userId: string, code: string) {
  const t = await tokenRequest(
    new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: spirisRedirectUri() }),
  );
  await storeTokens(userId, t);
}

export async function getConnection(userId: string) {
  const db = await admin();
  const { data, error } = await db
    .from("spiris_connections")
    .select("user_id, expires_at, scopes, created_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function disconnect(userId: string) {
  const db = await admin();
  await db.from("spiris_connections").delete().eq("user_id", userId);
}

async function accessToken(userId: string): Promise<string> {
  const db = await admin();
  const { data, error } = await db
    .from("spiris_connections")
    .select("access_token, refresh_token, expires_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Spiris är inte kopplat för det här kontot.");
  if (new Date(data.expires_at).getTime() - Date.now() > 60_000) return data.access_token;
  const t = await tokenRequest(new URLSearchParams({ grant_type: "refresh_token", refresh_token: data.refresh_token }));
  await storeTokens(userId, t);
  return t.access_token;
}

export async function spirisFetch<T>(
  userId: string,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = await accessToken(userId);
  const res = await fetch(`${apiBase()}${path}`, {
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
    console.error("[Spiris] api error", init.method ?? "GET", path, res.status, text);
    let message = `Spiris svarade med fel (${res.status}).`;
    try {
      const parsed = JSON.parse(text);
      const info = parsed?.DeveloperErrorMessage ?? parsed?.ErrorMessage ?? parsed?.Message ?? parsed?.message;
      if (typeof info === "string") message = `Spiris: ${info}`;
    } catch {
      /* keep default */
    }
    throw new Error(message);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

/** Hämtar alla sidor av en list-resurs ({ Meta, Data }). */
export async function spirisFetchAll<T = Record<string, unknown>>(userId: string, path: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 20; page++) {
    const sep = path.includes("?") ? "&" : "?";
    const res = await spirisFetch<{ Data?: T[]; Meta?: { TotalNumberOfPages?: number } }>(
      userId,
      `${path}${sep}$page=${page}&$pagesize=500`,
    );
    out.push(...(res.Data ?? []));
    if (!res.Meta?.TotalNumberOfPages || page >= res.Meta.TotalNumberOfPages) break;
  }
  return out;
}
