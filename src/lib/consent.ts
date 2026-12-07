/**
 * Samtycke för statistik- och annonsmätning (Google Analytics/Google Ads).
 * Rutan visas bara i länder där samtycke krävs (EES, UK, Schweiz, Kanada).
 * Valet sparas med tidpunkt och textversion som underlag.
 */
import { readAppMode } from "./app-mode";
import { isAppLoginPath } from "./app-browser-login";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export const STORAGE_KEY = "cookie_consent";
export const RECORD_KEY = "cookie_consent_record";
/** Höj när texten i rutan ändras. */
export const CONSENT_TEXT_VERSION = "2026-10-05";
export const OPEN_SETTINGS_EVENT = "bl:open-cookie-settings";
export const CONSENT_CHANGED_EVENT = "bl:consent-changed";

const CONSENT_COUNTRIES = ["AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT","LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES","SE","IS","LI","NO","GB","CH","CA"];
let consentRegion: Promise<boolean> | undefined;

export function isConsentRequiredRegion(): Promise<boolean> {
  return (consentRegion ??= lookupConsentRegion());
}

async function lookupConsentRegion(): Promise<boolean> {
  try {
    const res = await fetch("/cdn-cgi/trace", { signal: AbortSignal.timeout(2000) });
    if (!res.ok) return true;
    const country = (await res.text()).match(/^loc=([A-Z0-9]{2})$/m)?.[1];
    if (!country || country === "XX" || country === "T1") return true;
    return CONSENT_COUNTRIES.includes(country);
  } catch {
    return true;
  }
}

export function getStoredChoice(): "granted" | "denied" | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export async function canTrack(): Promise<boolean> {
  // Appskalet mäter ingenting, så där behövs varken samtycke eller cookieruta.
  if (readAppMode().native || (typeof window !== "undefined" && isAppLoginPath(window.location.pathname))) return false;
  const choice = getStoredChoice();
  if (choice !== null) return choice === "granted";
  const required = await isConsentRequiredRegion();
  const latest = getStoredChoice();
  return latest !== null ? latest === "granted" : !required;
}

export function saveChoice(decision: "granted" | "denied") {
  try {
    localStorage.setItem(STORAGE_KEY, decision);
    const prev = JSON.parse(localStorage.getItem(RECORD_KEY) || "[]") as unknown[];
    prev.push({
      decision,
      at: new Date().toISOString(),
      text_version: CONSENT_TEXT_VERSION,
      purposes: ["statistik", "annonsmätning"],
      recipients: ["Google (Analytics, Ads)"],
    });
    localStorage.setItem(RECORD_KEY, JSON.stringify(prev.slice(-20)));
  } catch {
    // ignorera
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: decision }));
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}
