import { getSiteBrand } from "@/lib/site-brand";
import { readAppMode } from "@/lib/app-mode";
import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { getStoredChoice, isConsentRequiredRegion, CONSENT_CHANGED_EVENT, OPEN_SETTINGS_EVENT } from "@/lib/consent";
import { Download, ExternalLink, MoreVertical, Share, X } from "lucide-react";
import { getPublicNoticeSettings } from "@/lib/notices.functions";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "byggliggaren_install_dismissed_at_v2";
const DAY_MS = 1000 * 60 * 60 * 24;

/** Av/på per sajt och "Inte nu"-tid styrs i Admin → Notiser. Hämtas först när rutan är på väg att visas. */
let installRules: Promise<{ show: boolean; later_days: number }> | null = null;
function loadInstallRules() {
  installRules ??= getPublicNoticeSettings({ data: { site: getSiteBrand() } })
    .then((r) => r.install_app)
    .catch(() => ({ show: true, later_days: 14 }));
  return installRules;
}

/** Sparad app eller appskalet: där visas aldrig någon uppmaning att installera. */
function isStandalone() {
  return readAppMode().installed;
}

function isIOS() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  // iPadOS 13+ reports as Mac; detect by touch support
  return /Mac/.test(ua) && typeof document !== "undefined" && (navigator.maxTouchPoints || 0) > 1;
}

function isSafari() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
}

function isAndroid() {
  if (typeof navigator === "undefined") return false;
  return /android/i.test(navigator.userAgent);
}

function isLovablePreview() {
  if (typeof window === "undefined") return false;
  try {
    if (window.self !== window.top) return true;
  } catch {
    return true;
  }
  const h = window.location.hostname;
  return (
    h.startsWith("id-preview--") ||
    h.startsWith("preview--") ||
    h.endsWith(".lovableproject.com") ||
    h.endsWith(".lovableproject-dev.com") ||
    h.endsWith(".beta.lovable.dev")
  );
}

export function InstallAppPrompt() {
  const onCheckin = useRouterState({ select: (s) => s.location.pathname.startsWith("/checkin") });
  const onNewLanding = useRouterState({ select: (s) => ["/", "/startsida-utkast", "/restaurang-utkast"].includes(s.location.pathname) });
  const [visible, setVisible] = useState(false);
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [showTip, setShowTip] = useState<"ios" | "android" | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  // Visa aldrig samtidigt som cookierutan: vänta tills besökaren gjort sitt val.
  const [cookieOpen, setCookieOpen] = useState(true);

  useEffect(() => {
    if (window.location.pathname.startsWith("/checkin") || getStoredChoice() !== null) {
      setCookieOpen(false);
    } else {
      void isConsentRequiredRegion().then((req) => {
        if (!req || getStoredChoice() !== null) setCookieOpen(false);
      });
    }
    const onChoice = () => setCookieOpen(false);
    const onOpen = () => setCookieOpen(true);
    window.addEventListener(CONSENT_CHANGED_EVENT, onChoice);
    window.addEventListener(OPEN_SETTINGS_EVENT, onOpen);
    return () => {
      window.removeEventListener(CONSENT_CHANGED_EVENT, onChoice);
      window.removeEventListener(OPEN_SETTINGS_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const inPreview = isLovablePreview();
    setPreviewMode(inPreview);
    if (isStandalone()) return;
    const dismissed = Number(localStorage.getItem(DISMISS_KEY) || 0);
    let active = true;
    const showIfAllowed = (after?: () => void) => {
      void loadInstallRules().then((r) => {
        if (!active || !r.show) return;
        if (dismissed && Date.now() - dismissed < r.later_days * DAY_MS) return;
        setVisible(true);
        after?.();
      });
    };

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
      showIfAllowed();
    };
    window.addEventListener("beforeinstallprompt", handler);

    // När installationsdialogen (knappen) öppnas ska denna banner inte ligga i vägen
    const hideForModal = () => {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
      setVisible(false);
      setShowTip(null);
    };
    window.addEventListener("byggliggaren:install-modal-open", hideForModal);

    // Show on mobile even when beforeinstallprompt never fires (iOS always, Android fallback)
    if (inPreview || isIOS() || isAndroid()) {
      const t = window.setTimeout(() => {
        showIfAllowed(() => { if (isIOS()) setShowTip("ios"); });
      }, 1200);
      return () => {
        active = false;
        window.removeEventListener("beforeinstallprompt", handler);
        window.removeEventListener("byggliggaren:install-modal-open", hideForModal);
        window.clearTimeout(t);
      };
    }

    return () => {
      active = false;
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("byggliggaren:install-modal-open", hideForModal);
    };
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
    setShowTip(null);
  }

  async function install() {
    if (deferred) {
      try {
        await deferred.prompt();
        await deferred.userChoice;
      } catch {
        /* ignore */
      }
      setDeferred(null);
      setVisible(false);
      return;
    }
    if (previewMode) {
      setShowTip(isAndroid() ? "android" : "ios");
    } else if (isIOS()) {
      setShowTip("ios");
    } else if (isAndroid()) {
      setShowTip("android");
    }
  }

  function openPublishedSite() {
    window.open(getSiteBrand() === "personalloggen" ? "https://restaurangboken.se" : getSiteBrand() === "pizza" ? "https://pizzaregistret.se" : "https://byggliggaren.com", "_blank", "noopener,noreferrer");
  }

  // Incheckningen ska vara ostörd: ingen uppmaning ovanpå stämplingen.
  if (!visible || cookieOpen || onCheckin || (onNewLanding && getSiteBrand() !== "pizza")) return null;

  return (
    <div data-install-app-prompt className="no-print fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-xl border border-border bg-card shadow-lg">
      <div className="flex items-start gap-3 p-3">
        <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
          <Download className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{getSiteBrand() === "personalloggen" ? "Installera restaurangboken.se" : getSiteBrand() === "pizza" ? "Installera Pizzaregistret" : "Installera Byggliggaren"}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Lägg till på hemskärmen för snabb åtkomst och kamera för QR-incheckning.
          </p>
          {previewMode && (
            <p className="mt-2 text-xs text-muted-foreground">
              Installering fungerar inte inne i förhandsvisningen. Öppna den publicerade sidan på mobilen först.
            </p>
          )}
          {showTip === "ios" && (
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              <p className="flex flex-wrap items-center gap-1">
                På iPhone: öppna sidan i <strong>Safari</strong>, tryck på <Share className="h-3.5 w-3.5" /> och välj <strong>Lägg till på hemskärmen</strong>.
              </p>
              <p>Chrome på iPhone kan inte installera webbappen – använd Safari.</p>
            </div>
          )}
          {showTip === "android" && (
            <p className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              I Chrome: tryck på <MoreVertical className="h-3.5 w-3.5" /> (menyn uppe till höger) och välj <strong>Installera app</strong> eller <strong>Lägg till på startskärmen</strong>.
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {previewMode && (
              <button
                onClick={openPublishedSite}
                className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                Öppna publicerad sida <ExternalLink className="h-3.5 w-3.5" />
              </button>
            )}
            {!showTip && (
              <button
                onClick={install}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                Installera
              </button>
            )}
              <button
                onClick={dismiss}
                className="rounded-md border border-input px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
              >
                Inte nu
              </button>
          </div>
        </div>
        <button
          onClick={dismiss}
          aria-label="Stäng"
          className="rounded-md p-1 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
