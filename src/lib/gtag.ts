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

export function gtagEvent(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  const fn =
    window.gtag ??
    ((...args: unknown[]) => {
      window.dataLayer!.push(args);
    });
  fn("event", name, params);
}

const LOGIN_CONVERSION_KEY = "bl_login_conversion_sent";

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
