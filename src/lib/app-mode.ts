import { useEffect, useState } from "react";
import { appNotActivatedText, appWebManagedText } from "./app-identity";

/**
 * Hur sidan körs: i appskalet (App Store/Google Play), som sparad app på hemskärmen
 * eller i en vanlig webbläsare. Styr sådant som inte hör hemma i en app – t.ex.
 * "Installera appen"-knappar – utan att webbläsarens QR-flöde påverkas.
 */
export type AppMode = { installed: boolean; native: boolean };

/** Alla tre apparna (Byggliggaren, Restaurangboken och Entreprenadkoll) märker sig i webbläsarnamnet. */
export const NATIVE_APP_UA = /(?:Byggliggaren|Restaurangboken|Entreprenadkoll)App\//;
const PREVIEW_KEY = "app-preview";

export function detectAppMode(env: {
  userAgent: string;
  standalone: boolean;
  capacitorNative: boolean;
  previewOverride: string | null;
}): AppMode {
  const native = env.capacitorNative || NATIVE_APP_UA.test(env.userAgent) || env.previewOverride === "native";
  return { native, installed: native || env.standalone || env.previewOverride === "1" };
}

function isPreviewHost(host: string) {
  return host === "localhost" || /^id-preview--.*\.lovable\.app$/.test(host);
}

/** Förhandsvisning: ?app=1 (sparad app) eller ?app=native (appskalet) följer med i fliken; ?app=0 stänger av. */
function readPreviewOverride(): string | null {
  try {
    if (!isPreviewHost(window.location.hostname)) return null;
    const p = new URLSearchParams(window.location.search).get("app");
    if (p === "0") { window.sessionStorage.removeItem(PREVIEW_KEY); return null; }
    if (p === "1" || p === "native") { window.sessionStorage.setItem(PREVIEW_KEY, p); return p; }
    return window.sessionStorage.getItem(PREVIEW_KEY);
  } catch { return null; }
}

export function readAppMode(): AppMode {
  if (typeof window === "undefined") return { installed: false, native: false };
  const capacitor = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return detectAppMode({
    userAgent: window.navigator.userAgent || "",
    standalone:
      window.matchMedia?.("(display-mode: standalone)").matches === true ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true,
    capacitorNative: capacitor?.isNativePlatform?.() === true,
    previewOverride: readPreviewOverride(),
  });
}

/** Läses först efter att sidan laddats i webbläsaren, så serverns och webbläsarens första bild är lika. */
export function useAppMode(): AppMode & { ready: boolean } {
  const [mode, setMode] = useState<AppMode & { ready: boolean }>({ installed: false, native: false, ready: false });
  useEffect(() => { setMode({ ...readAppMode(), ready: true }); }, []);
  return mode;
}

/** Neutral text i appskalet där webben visar aktivering, priser eller köp (Apples regler för köp utanför appen). */
export const APP_WEB_MANAGED_TEXT = appWebManagedText("byggliggaren");

/** Kort besked överst i ett oaktiverat projekt i appskalet: vad som väntar och var det görs, utan pris eller köpknapp. */
export const APP_NOT_ACTIVATED_TEXT = appNotActivatedText("byggliggaren");

/** Appskalet utan tillägget: fälten visas låsta med den här texten i stället för köp och priser. */
export const APP_ADDON_WEB_TEXT = "Tillägget aktiveras på byggliggaren.com. När det är aktiverat låses fälten upp här i appen.";

const chromeObserved = new WeakSet<Document>();

/**
 * Märker sidan som appskal: plats för telefonens statusrad och ingen textmarkering vid långtryck.
 * Sidhuvudets metataggar skrivs om vid varje sidbyte, så inställningen bevakas och sätts tillbaka –
 * annars hamnar sidhuvudet under telefonens klocka efter första navigeringen.
 */
export function applyNativeAppChrome(doc: Document, native: boolean) {
  if (!native) return;
  const apply = () => {
    doc.documentElement.classList.add("app-native");
    const viewport = doc.querySelector('meta[name="viewport"]');
    const content = viewport?.getAttribute("content") ?? "";
    if (viewport && !content.includes("viewport-fit")) viewport.setAttribute("content", `${content}, viewport-fit=cover`);
  };
  apply();
  if (typeof MutationObserver === "undefined" || !doc.head || chromeObserved.has(doc)) return;
  chromeObserved.add(doc);
  new MutationObserver(apply).observe(doc.head, { childList: true, subtree: true, attributes: true, attributeFilter: ["content"] });
}
