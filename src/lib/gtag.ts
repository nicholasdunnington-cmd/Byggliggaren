/**
 * Google tag (gtag.js) hjälpfunktioner.
 * Konverteringen räknas först när användaren faktiskt är inne i inloggat läge.
 */
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Mät-ID från Google-taggen du angav. */
export const GA_MEASUREMENT_ID = "G-4C0CYCLHKS";

export function gtagEvent(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  const fn =
    window.gtag ??
    ((...args: unknown[]) => {
      window.dataLayer!.push(args);
    });
  fn("event", name, { send_to: GA_MEASUREMENT_ID, ...params });
}

const LOGIN_CONVERSION_KEY = "bl_login_conversion_sent";
const SIGNUP_CONVERSION_PREFIX = "bl_signup_conversion_";


/**
 * Skickar konverteringen "login" en gång per session, och endast när
 * användaren har en giltig session (dvs. är inne i inloggat läge).
 */
export function trackLoginConversion(userId?: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (window.sessionStorage.getItem(LOGIN_CONVERSION_KEY)) return;
    window.sessionStorage.setItem(LOGIN_CONVERSION_KEY, "1");
  } catch {
    // sessionStorage kan vara blockerad – skicka ändå
  }
  if (userId) {
    window.gtag?.("set", { user_id: userId });
  }
  gtagEvent("login", { method: "byggliggaren", value: 1 });
}

/**
 * Huvudkonverteringen: en person registrerar sig (nytt konto).
 * Skickas exakt en gång per användare (persisteras i localStorage) och
 * endast när kontot är nyskapat (inom 10 minuter) och användaren är inloggad.
 */
export function trackSignupConversion(user: {
  id: string;
  created_at?: string;
  email?: string | null;
} | null | undefined) {
  if (typeof window === "undefined" || !user?.id) return;

  const created = user.created_at ? Date.parse(user.created_at) : NaN;
  const isNew = Number.isFinite(created) && Date.now() - created < 10 * 60 * 1000;
  if (!isNew) return;

  const key = `${SIGNUP_CONVERSION_PREFIX}${user.id}`;
  try {
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
  } catch {
    // localStorage kan vara blockerad – skicka ändå
  }

  window.gtag?.("set", { user_id: user.id });
  gtagEvent("sign_up", { method: "byggliggaren" });
  // Google Ads-konverteringen "Registrering" är importerad från GA4 och
  // räknar exakt denna händelse – namnet måste matcha.
  gtagEvent("ads_conversion_Registrering_1", { method: "byggliggaren" });
}


