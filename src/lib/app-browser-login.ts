/**
 * Browser-safe: Google-inloggning i appskalet.
 * Google tillåter inte inloggning i en inbäddad webbvy, så appen öppnar telefonens egen webbläsare ovanpå appen.
 * Där loggar personen in, och sidan lämnar en engångskod tillbaka till appen via appens egen adress.
 * Koden går bara att lösa in tillsammans med en hemlighet som aldrig lämnar appen, så en kod som hamnar fel är värdelös.
 */
import { appFor, appForScheme } from "./app-identity";
import { nativePlugin } from "./native-bridge";

/** Byggliggarens egen adress; Restaurangbokens app har sin egen (se app-identity). */
export const APP_URL_SCHEME = appFor("byggliggaren").appId;
export const APP_LOGIN_PATH = "/app-login";
/** The browser hand-off is part of app login, not a marketing visit. */
export function isAppLoginPath(pathname: string): boolean {
  return pathname === APP_LOGIN_PATH || pathname === `${APP_LOGIN_PATH}/`;
}
/** 32 slumpade byte som base64url. */
export const APP_LOGIN_TOKEN = /^[A-Za-z0-9_-]{43}$/;
export const APP_LOGIN_PENDING_KEY = "app-login-pending";
/** Så länge får en påbörjad inloggning i webbläsaren ta. */
export const APP_LOGIN_PENDING_MAX_AGE_MS = 10 * 60_000;
const VERIFIER_KEY = "app-login-verifier";

export type AppLoginProvider = "google" | "apple";

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomAppLoginToken(): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256Base64Url(value: string): Promise<string> {
  return base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

export function appLoginStartUrl(origin: string, provider: AppLoginProvider, challenge: string): string {
  return `${origin}${APP_LOGIN_PATH}?provider=${provider}&c=${challenge}`;
}

/** Återvägen till appen som hör till sajten inloggningen gjordes på. */
export function appLoginReturnUrl(code: string, brand?: string | null): string {
  return `${appFor(brand).appId}://login?code=${code}`;
}

/** Koden ur adressen som öppnade appen, eller null om adressen är något annat. */
export function appLoginReturnCode(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const match = /^([a-z][a-z0-9.]*):\/\/login\/?\?([^#]*)/i.exec(url);
  if (!match || !appForScheme(match[1] ?? "")) return null;
  const code = new URLSearchParams(match[2] ?? "").get("code");
  return code && APP_LOGIN_TOKEN.test(code) ? code : null;
}

export type AppLoginPending = { provider: AppLoginProvider; challenge: string; at: number };

export function parseAppLoginPending(raw: string | null, now: number): AppLoginPending | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<AppLoginPending>;
    if ((v.provider !== "google" && v.provider !== "apple") || typeof v.challenge !== "string" || !APP_LOGIN_TOKEN.test(v.challenge)) return null;
    if (typeof v.at !== "number" || now - v.at > APP_LOGIN_PENDING_MAX_AGE_MS || now < v.at) return null;
    return { provider: v.provider, challenge: v.challenge, at: v.at };
  } catch { return null; }
}

/** Finns bara i appversioner som har både webbläsarfönstret och återvägen till appen. */
export function appBrowserLoginAvailable(win?: unknown): boolean {
  return nativePlugin("Browser", win) !== null && nativePlugin("App", win) !== null;
}

export async function startAppBrowserLogin(provider: AppLoginProvider, origin: string): Promise<void> {
  const browser = nativePlugin("Browser");
  if (!browser) throw new Error("Browser saknas");
  const verifier = randomAppLoginToken();
  window.sessionStorage.setItem(VERIFIER_KEY, verifier);
  // A popover requires an iPad anchor; full-screen works on both iPhone and iPad.
  await browser.call("open", { url: appLoginStartUrl(origin, provider, await sha256Base64Url(verifier)), presentationStyle: "fullscreen" });
}

export async function closeAppBrowser(): Promise<void> {
  try { await nativePlugin("Browser")?.call("close"); } catch { /* fönstret är redan stängt */ }
}

/** Anropas när webbläsaren lämnar tillbaka en kod till appen. Hemligheten används en gång och tas sedan bort. */
export function onAppLoginReturn(callback: (code: string, verifier: string) => void): () => void {
  const app = nativePlugin("App");
  if (!app) return () => {};
  return app.on("appUrlOpen", (data) => {
    const code = appLoginReturnCode((data as { url?: unknown } | null)?.url);
    if (!code) return;
    const verifier = window.sessionStorage.getItem(VERIFIER_KEY);
    window.sessionStorage.removeItem(VERIFIER_KEY);
    if (verifier && APP_LOGIN_TOKEN.test(verifier)) callback(code, verifier);
  });
}
