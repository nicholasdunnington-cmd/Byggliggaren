/**
 * Google tag (gtag.js) – laddas bara när besökaren får mätas
 * (samtycke givet, eller land där samtycke inte krävs).
 */
import { canTrack, CONSENT_CHANGED_EVENT } from "@/lib/consent";

/** Mät-ID från Google-taggen. */
export const GA_MEASUREMENT_ID = "G-4C0CYCLHKS";

let loading: Promise<boolean> | undefined;

function setConsent(decision: "granted" | "denied") {
  (window as unknown as Record<string, boolean>)[`ga-disable-${GA_MEASUREMENT_ID}`] =
    decision === "denied";
  window.gtag?.("consent", "update", {
    ad_storage: decision,
    ad_user_data: decision,
    ad_personalization: decision,
    analytics_storage: decision,
  });
}

/** Laddar taggen om mätning är tillåten. Returnerar om den får användas. */
export function loadGoogleTag(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  return (loading ??= (async () => {
    const allowed = await canTrack();
    if (!allowed) {
      loading = undefined; // kan laddas senare vid samtycke
      return false;
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag =
      window.gtag ??
      function gtag(..._args: unknown[]) {
        // gtag.js reads command entries as Arguments, not ordinary arrays.
        // eslint-disable-next-line prefer-rest-params -- Google's command queue requires Arguments
        window.dataLayer?.push(arguments);
      };
    window.gtag("consent", "default", {
      ad_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "granted",
      analytics_storage: "granted",
    });
    setConsent("granted");
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID);
    if (!document.querySelector("script[data-google-tag]")) {
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
      s.dataset.googleTag = "";
      document.head.appendChild(s);
    }
    return true;
  })());
}

if (typeof window !== "undefined") {
  window.addEventListener(CONSENT_CHANGED_EVENT, (e) => {
    const d = (e as CustomEvent).detail as "granted" | "denied";
    if (d === "granted") void loadGoogleTag().then(() => setConsent("granted"));
    else setConsent("denied");
  });
  // Ändrat val i en annan flik
  window.addEventListener("storage", (e) => {
    if (e.key !== "cookie_consent") return;
    if (e.newValue === "granted") void loadGoogleTag().then(() => setConsent("granted"));
    else if (e.newValue === "denied") setConsent("denied");
  });
}

export async function gtagEvent(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return false;
  if (!(await loadGoogleTag())) return false;
  if (!(await canTrack()) || !window.gtag) return false;
  window.gtag?.("event", name, { send_to: GA_MEASUREMENT_ID, ...params });
  return true;
}

const LOGIN_CONVERSION_KEY = "bl_login_conversion_sent";
const SIGNUP_CONVERSION_PREFIX = "bl_signup_conversion_";

/** "login" en gång per session när användaren är inloggad. */
export function trackLoginConversion(_userId?: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (window.sessionStorage.getItem(LOGIN_CONVERSION_KEY)) return;
    window.sessionStorage.setItem(LOGIN_CONVERSION_KEY, "1");
  } catch {
    // skicka ändå
  }
  void gtagEvent("login", { method: "byggliggaren" });
}

/**
 * Analys av nytt konto (inte Google Ads-målet Registrering). En gång per användare,
 * endast när kontot är nyskapat (inom 10 minuter).
 */
export function trackSignupConversion(
  user:
    | {
        id: string;
        created_at?: string;
        email?: string | null;
      }
    | null
    | undefined,
) {
  if (typeof window === "undefined" || !user?.id) return;

  const created = user.created_at ? Date.parse(user.created_at) : NaN;
  const isNew = Number.isFinite(created) && Date.now() - created < 10 * 60 * 1000;
  if (!isNew) return;

  const key = `${SIGNUP_CONVERSION_PREFIX}${user.id}`;
  try {
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
  } catch {
    // skicka ändå
  }

  void gtagEvent("sign_up", { method: "byggliggaren" });
  // Google Ads-målet Registrering skickas först efter användarens första sparade projekt.
}

const LOGIN_INTENT_KEY = "bl_registration_intent_sent";
let registrationIntentPending = false;

/**
 * Analys av startad inloggning, aldrig en registreringskonvertering.
 * En gång per session, utan att fördröja Google-inloggningen.
 * Endast Byggliggaren (Google Ads-kontot gäller varken Pizzaregistret eller restaurangboken.se).
 * Följer samtyckesvalet via gtagEvent.
 */
export async function trackRegistrationIntent(method: "email_link" | "google" | "apple") {
  if (typeof window === "undefined") return;
  if (isOtherBrandHost()) return;
  if (registrationIntentPending) return;
  try {
    if (window.sessionStorage.getItem(LOGIN_INTENT_KEY)) return;
  } catch {
    // skicka ändå
  }
  registrationIntentPending = true;
  try {
    // Markera bara en tillåten signal. Blockerade försök spelas aldrig upp senare.
    const sent = await gtagEvent("login_intent", { method });
    if (!sent) return;
    try {
      window.sessionStorage.setItem(LOGIN_INTENT_KEY, "1");
    } catch {
      // mätningen fungerar även utan lagring
    }
  } finally {
    registrationIntentPending = false;
  }
}

const PROJECT_CREATED_PREFIX = "bl_project_created_sent_";
const PURCHASE_PREFIX = "bl_purchase_sent_";
const PROJECT_REGISTRATION_PREFIX = "bl_project_registration_sent_";
const pendingEvents = new Set<string>();

function isOtherBrandHost() {
  return /pizz(a|eria)registret\.se|restaurangboken\.se|personalloggen\.se/i.test(
    window.location.hostname,
  );
}

/** Skickar en händelse högst en gång per nyckel; blockerade försök markeras aldrig som skickade. */
async function sendOnce(key: string, name: string, params: Record<string, unknown>) {
  if (pendingEvents.has(key)) return false;
  pendingEvents.add(key);
  try {
    try {
      if (window.localStorage.getItem(key)) return false;
    } catch {
      // skicka ändå
    }
    const sent = await gtagEvent(name, params);
    if (!sent) return false;
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // mätningen fungerar även utan lagring
    }
    return true;
  } finally {
    pendingEvents.delete(key);
  }
}

/** Sparat projekt; Registrering räknas bara vid ägarens första projekt. Inga identiteter skickas. */
export async function trackProjectCreated(
  projectId: string,
  owner?: { id: string; previousOwnedCount: number },
) {
  if (typeof window === "undefined" || !projectId || isOtherBrandHost()) return false;
  const sent = await sendOnce(`${PROJECT_CREATED_PREFIX}${projectId}`, "project_created", {});
  if (owner?.id && owner.previousOwnedCount === 0) {
    await sendOnce(`${PROJECT_REGISTRATION_PREFIX}${owner.id}`, "Registrering", {
      method: "project_created",
    });
  }
  return sent;
}

/**
 * Betald aktivering: skickas bara för en betald faktura, med fakturans faktiska belopp.
 * Gratisstarter (verkstädernas första månad) räknas aldrig som köp.
 */
export async function trackProjectPurchase(invoice: {
  invoiceId: string;
  amountMinor: number;
  currency: string;
}) {
  if (typeof window === "undefined" || isOtherBrandHost()) return false;
  if (!invoice.invoiceId || !(invoice.amountMinor > 0)) return false;
  return sendOnce(`${PURCHASE_PREFIX}${invoice.invoiceId}`, "purchase", {
    transaction_id: invoice.invoiceId,
    value: invoice.amountMinor / 100,
    currency: invoice.currency.toUpperCase(),
  });
}
