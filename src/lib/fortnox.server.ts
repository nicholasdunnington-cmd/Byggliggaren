// Server-only Fortnox helpers: OAuth token storage/refresh and API access.
const AUTH_URL = "https://apps.fortnox.se/oauth-v1/auth";
const TOKEN_URL = "https://apps.fortnox.se/oauth-v1/token";
const API_BASE = "https://api.fortnox.se";

export const FORTNOX_SCOPES = [
  "timereporting",
  "invoice",
  "customer",
  "article",
  "companyinformation",
  "project",
].join(" ");

export function fortnoxRedirectUri() {
  return process.env["FORTNOX_REDIRECT_URI"] || "https://byggliggaren.com/api/public/fortnox/callback";
}

function credentials() {
  const clientId = process.env["FORTNOX_CLIENT_ID"];
  const clientSecret = process.env["FORTNOX_CLIENT_SECRET"];
  if (!clientId || !clientSecret) throw new Error("Fortnox är inte konfigurerat (saknar klientuppgifter).");
  return { clientId, clientSecret };
}

export function buildAuthorizeUrl(state: string) {
  const { clientId } = credentials();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: fortnoxRedirectUri(),
    scope: FORTNOX_SCOPES,
    state,
    access_type: "offline",
    response_type: "code",
    account_type: "service",
  });
  return `${AUTH_URL}?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  scope?: string;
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
    console.error("[Fortnox] token error", res.status, text);
    throw new Error("Kunde inte hämta åtkomst från Fortnox. Försök koppla om kontot.");
  }
  return JSON.parse(text) as TokenResponse;
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function storeTokens(userId: string, t: TokenResponse) {
  const db = await admin();
  const { error } = await db.from("fortnox_connections").upsert(
    {
      user_id: userId,
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      expires_at: new Date(Date.now() + (t.expires_in ?? 3600) * 1000).toISOString(),
      scopes: t.scope ?? FORTNOX_SCOPES,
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
      redirect_uri: fortnoxRedirectUri(),
    }),
  );
  await storeTokens(userId, t);
}

export async function getConnection(userId: string) {
  const db = await admin();
  const { data, error } = await db
    .from("fortnox_connections")
    .select("user_id, expires_at, scopes, created_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function disconnect(userId: string) {
  const db = await admin();
  await db.from("fortnox_connections").delete().eq("user_id", userId);
}

/** Returns a valid access token, refreshing it when needed. */
async function accessToken(userId: string): Promise<string> {
  const db = await admin();
  const { data, error } = await db
    .from("fortnox_connections")
    .select("access_token, refresh_token, expires_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Fortnox är inte kopplat för det här kontot.");

  const expiresAt = new Date(data.expires_at).getTime();
  if (expiresAt - Date.now() > 60_000) return data.access_token;

  const t = await tokenRequest(
    new URLSearchParams({ grant_type: "refresh_token", refresh_token: data.refresh_token }),
  );
  await storeTokens(userId, t);
  return t.access_token;
}

export async function fortnoxFetch<T>(
  userId: string,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = await accessToken(userId);
  const res = await fetch(`${API_BASE}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error("[Fortnox] api error", init.method ?? "GET", path, res.status, text);
    let message = `Fortnox svarade med fel (${res.status}).`;
    try {
      const parsed = JSON.parse(text);
      const info = parsed?.ErrorInformation ?? parsed?.message;
      if (info?.message || info?.Message) message = `Fortnox: ${info.message ?? info.Message}`;
      else if (typeof info === "string") message = `Fortnox: ${info}`;
    } catch {
      /* keep default message */
    }
    throw new Error(message);
  }
  return (text ? JSON.parse(text) : {}) as T;
}
