import { useEffect, useState } from "react";
import { Download, X, Share, MoreVertical } from "lucide-react";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "byggliggaren_install_dismissed_at";
const DISMISS_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIOS() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
}

function isAndroid() {
  if (typeof navigator === "undefined") return false;
  return /android/i.test(navigator.userAgent);
}

function inPreviewFrame() {
  if (typeof window === "undefined") return true;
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
  const [visible, setVisible] = useState(false);
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [showTip, setShowTip] = useState<"ios" | "android" | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (inPreviewFrame() || isStandalone()) return;
    const dismissed = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (dismissed && Date.now() - dismissed < DISMISS_MS) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", handler);

    // Show on mobile even when beforeinstallprompt never fires (iOS always, Android fallback)
    if (isIOS() || isAndroid()) {
      const t = window.setTimeout(() => setVisible(true), 3000);
      return () => {
        window.removeEventListener("beforeinstallprompt", handler);
        window.clearTimeout(t);
      };
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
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
    if (isIOS()) {
      setShowTip("ios");
    } else if (isAndroid()) {
      setShowTip("android");
    }
  }

  if (!visible) return null;

  return (
    <div className="no-print fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-xl border border-border bg-card shadow-lg">
      <div className="flex items-start gap-3 p-3">
        <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
          <Download className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Installera Byggliggaren</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Lägg till på hemskärmen för snabb åtkomst och kamera för QR-incheckning.
          </p>
          {showTip === "ios" && (
            <p className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              I Safari: tryck på <Share className="h-3.5 w-3.5" /> (Dela) längst ner, scrolla och välj <strong>Lägg till på hemskärmen</strong>.
            </p>
          )}
          {showTip === "android" && (
            <p className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              I Chrome: tryck på <MoreVertical className="h-3.5 w-3.5" /> (menyn uppe till höger) och välj <strong>Installera app</strong> eller <strong>Lägg till på startskärmen</strong>.
            </p>
          )}
          {!showTip && (
            <div className="mt-2 flex gap-2">
              <button
                onClick={install}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                Installera
              </button>
              <button
                onClick={dismiss}
                className="rounded-md border border-input px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
              >
                Inte nu
              </button>
            </div>
          )}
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
