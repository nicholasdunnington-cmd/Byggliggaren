/**
 * Browser-safe: länkar på byggliggaren.com som ska öppna appen när den finns installerad.
 * Telefonen kopplar ihop webbplatsen och appen via intyget på /.well-known/apple-app-site-association;
 * utan appen öppnas samma adress i webbläsaren precis som förut.
 * Bara incheckningslänken (QR-skylten) och inloggningslänken i mejlet ingår – inga säljsidor.
 */
import { isAppLoginPath } from "./app-browser-login";
import { APPLE_TEAM_ID, APPS, appForHost } from "./app-identity";

/** Apples team-ID följt av appens ID. Måste stämma med appbygget, annars avstår bygget från länkarna. */
export const APPLE_APP_ID = `${APPLE_TEAM_ID}.${APPS.byggliggaren.appId}`;
/** Alla adresser som har en egen app: Byggliggarens och Restaurangbokens. Varje adress öppnar bara sin egen app. */
export const APP_LINK_HOSTS: readonly string[] = Object.values(APPS).flatMap((app) => app.hosts);
export const MAIL_LOGIN_PATH = "/mejl-inlogg";
/** Inloggningsmejl som lämnar över till appen. Lösenordsbyte, inbjudan och adressbyte går som förut. */
export const MAIL_LOGIN_TYPES = ["magiclink", "signup"] as const;
export type MailLoginType = (typeof MAIL_LOGIN_TYPES)[number];
export type MailLogin = { token: string; type: MailLoginType; next: string };

const CHECKIN_PATH = /^\/checkin\/[^/?#]+$/;
const MAIL_TOKEN = /^[A-Za-z0-9_-]{16,200}$/;
const isMailLoginType = (v: string): v is MailLoginType => (MAIL_LOGIN_TYPES as readonly string[]).includes(v);

export function isAppLinkHost(host: string): boolean {
  return appForHost(host) !== null;
}

/** Apples ID för appen som hör till adressen, eller null om adressen saknar app. */
export function appleAppIdForHost(host: string): string | null {
  const app = appForHost(host);
  return app ? `${APPLE_TEAM_ID}.${app.appId}` : null;
}

export function isMailLoginPath(pathname: string): boolean {
  return pathname === MAIL_LOGIN_PATH || pathname === `${MAIL_LOGIN_PATH}/`;
}

/** Övergångssidor mellan mejl/webbläsare och appen: ingen mätning och ingen cookieruta. */
export function isHandoffPath(pathname: string): boolean {
  return isAppLoginPath(pathname) || isMailLoginPath(pathname);
}

/** Intyget som Apple hämtar från webbplatsen. */
export function appleAppSiteAssociation(appId: string = APPLE_APP_ID) {
  const paths = ["/checkin/*", MAIL_LOGIN_PATH];
  return {
    applinks: {
      apps: [] as string[],
      details: [{ appIDs: [appId], appID: appId, paths, components: paths.map((path) => ({ "/": path })) }],
    },
  };
}

/** Adressen som öppnade appen → sidan appen ska visa, eller null om adressen inte hör hit. */
export function appLinkTarget(url: unknown): string | null {
  if (typeof url !== "string") return null;
  let parsed: URL;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.protocol !== "https:" || !isAppLinkHost(parsed.host)) return null;
  if (CHECKIN_PATH.test(parsed.pathname)) return parsed.pathname + parsed.search;
  if (isMailLoginPath(parsed.pathname)) return MAIL_LOGIN_PATH + parsed.search;
  return null;
}

/**
 * Inloggningsmejlet: gör om inloggningstjänstens länk till samma inloggning på Byggliggarens egen adress,
 * så att telefonen kan öppna den i appen. Avviker länken på något sätt lämnas den orörd.
 */
export function mailLoginLink(verifyUrl: string): string {
  try {
    const source = new URL(verifyUrl);
    if (source.protocol !== "https:" || !source.hostname.endsWith(".supabase.co") || source.pathname !== "/auth/v1/verify") return verifyUrl;
    for (const key of source.searchParams.keys()) if (key !== "token" && key !== "type" && key !== "redirect_to") return verifyUrl;
    const token = source.searchParams.get("token") ?? "";
    const type = source.searchParams.get("type") ?? "";
    if (!MAIL_TOKEN.test(token) || !isMailLoginType(type)) return verifyUrl;
    const target = new URL(source.searchParams.get("redirect_to") ?? "");
    // Bara Byggliggarens mejl skrivs om; Restaurangbokens inloggningsmejl går som förut tills dess app är publicerad.
    if (target.protocol !== "https:" || appForHost(target.host)?.key !== "byggliggaren" || target.hash) return verifyUrl;
    const link = new URL(MAIL_LOGIN_PATH, target.origin);
    link.searchParams.set("t", token);
    link.searchParams.set("k", type);
    link.searchParams.set("r", target.pathname + target.search);
    return link.toString();
  } catch {
    return verifyUrl;
  }
}

/** Läser inloggningen ur sidans adress. Återvägen måste vara en sida på samma webbplats. */
export function parseMailLogin(search: string): MailLogin | null {
  const params = new URLSearchParams(search);
  const token = params.get("t") ?? "";
  const type = params.get("k") ?? "";
  const next = params.get("r") ?? "/projekt";
  if (!MAIL_TOKEN.test(token) || !isMailLoginType(type)) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return { token, type, next };
}

/** Inloggningstjänstens ursprungliga länk: webbläsaren går vidare dit, precis som mejlet gjorde förut. */
export function mailLoginVerifyUrl(authBaseUrl: string, origin: string, login: MailLogin): string {
  const url = new URL("/auth/v1/verify", authBaseUrl);
  url.searchParams.set("redirect_to", origin + login.next);
  url.searchParams.set("token", login.token);
  url.searchParams.set("type", login.type);
  return url.toString();
}
