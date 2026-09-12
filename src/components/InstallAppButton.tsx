import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Smartphone, Share, MoreVertical, X, Apple, Chrome } from "lucide-react";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIOS() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  return /Mac/.test(ua) && (navigator.maxTouchPoints || 0) > 1;
}

function isAndroid() {
  if (typeof navigator === "undefined") return false;
  return /android/i.test(navigator.userAgent);
}

type Variant = "primary" | "outline" | "ghost" | "inline";
type Size = "sm" | "default";

const sizes: Record<Size, { pad: string; text: string; circle: string; icon: string; gap: string }> = {
  sm: { pad: "px-4 py-2", text: "text-sm", circle: "h-7 w-7", icon: "h-3.5 w-3.5", gap: "gap-2" },
  default: { pad: "pl-2 pr-6 py-2", text: "text-base", circle: "h-9 w-9", icon: "h-4 w-4", gap: "gap-3" },
};

export function InstallAppButton({
  variant = "primary",
  size = "sm",
  label = "Installera appen",
  className = "",
}: {
  variant?: Variant;
  size?: Size;
  label?: string;
  className?: string;
}) {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
  const s = sizes[size];

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isStandalone()) {
      setInstalled(true);
      return;
    }
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
    };
    const installedHandler = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", installedHandler);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  // Lås bakgrundsscroll + stäng med Escape medan dialogen är öppen
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (installed) return null;

  async function onClick() {
    if (deferred) {
      try {
        await deferred.prompt();
        const { outcome } = await deferred.userChoice;
        if (outcome === "accepted") setInstalled(true);
      } catch {
        /* ignore */
      }
      setDeferred(null);
      return;
    }
    setOpen(true);
    // Dölj den automatiska installationsbannern så inte två popupar ligger över varandra
    try {
      window.dispatchEvent(new CustomEvent("byggliggaren:install-modal-open"));
    } catch {
      /* ignore */
    }
  }

  const base =
    "group inline-flex items-center rounded-full font-semibold transition-colors whitespace-nowrap";
  const variants: Record<Variant, string> = {
    primary: `bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm ${s.pad} ${s.text} ${s.gap}`,
    outline: `bg-transparent text-foreground border-2 border-border hover:bg-muted hover:border-muted-foreground/30 ${s.pad} ${s.text} ${s.gap}`,
    ghost:
      "border border-border bg-card text-foreground hover:bg-accent px-4 py-2 text-sm gap-2",
    inline:
      "text-primary hover:underline px-1 py-0.5 text-sm gap-2",
  };

  const circleCls =
    variant === "outline"
      ? "bg-muted text-foreground group-hover:bg-muted-foreground/20"
      : "bg-primary-foreground/15 group-hover:bg-primary-foreground/25";

  return (
    <>
      <button type="button" onClick={onClick} className={`${base} ${variants[variant]} ${className}`}>
        <span className={`inline-flex items-center justify-center rounded-full ${circleCls} ${s.circle}`}>
          <Smartphone className={s.icon} />
        </span>
        {label}
      </button>

      {open &&
        createPortal(
        <>
      {isIOS() && (
        <>
          {/* Animated arrow pointing to Safari's share button (bottom center on iPhone) */}
          <div className="fixed inset-x-0 bottom-16 z-[2147483646] flex justify-center pointer-events-none">
            <div className="flex flex-col items-center animate-bounce">
              <span className="rounded-full bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 shadow-lg mb-1 whitespace-nowrap">
                Tryck här ↓
              </span>
              <svg width="34" height="44" viewBox="0 0 34 44" fill="none" className="drop-shadow-lg">
                <path d="M17 4 L17 34 M17 34 L6 22 M17 34 L28 22" stroke="hsl(var(--primary))" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </>
      )}

      {(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Spara Byggliggaren på hemskärmen"
          className="fixed inset-0 z-[2147483646] flex items-end sm:items-center justify-center bg-black/50 p-3"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-2xl bg-card border border-border shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-primary/10 text-primary p-2">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Spara Byggliggaren på hemskärmen</p>
                  <p className="text-xs text-muted-foreground">Använd som app – snabb åtkomst vid incheck</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Stäng"
                className="-m-1 rounded-md p-2.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-5 pb-5 space-y-3">
              <div className="rounded-xl border border-border p-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Apple className="h-4 w-4" /> iPhone / iPad (Safari)
                </div>
                <ol className="mt-2 space-y-1.5 text-sm text-muted-foreground list-decimal pl-5">
                  <li>Öppna sidan i <strong className="text-foreground">Safari</strong></li>
                  <li className="flex flex-wrap items-center gap-1">
                    Tryck på <Share className="h-3.5 w-3.5" /> dela-knappen
                  </li>
                  <li>
                    Välj <strong className="text-foreground">Lägg till på hemskärmen</strong>
                  </li>
                </ol>
              </div>

              <div className="rounded-xl border border-border p-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Chrome className="h-4 w-4" /> Android (Chrome)
                </div>
                <ol className="mt-2 space-y-1.5 text-sm text-muted-foreground list-decimal pl-5">
                  <li className="flex flex-wrap items-center gap-1">
                    Tryck på <MoreVertical className="h-3.5 w-3.5" /> menyn uppe till höger
                  </li>
                  <li>
                    Välj <strong className="text-foreground">Installera app</strong> eller{" "}
                    <strong className="text-foreground">Lägg till på startskärmen</strong>
                  </li>
                </ol>
              </div>

              <p className="text-xs text-muted-foreground">
                Ingen App Store krävs – Byggliggaren körs som en app direkt i telefonen.
              </p>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent"
              >
                Stäng
              </button>
            </div>
          </div>
        </div>
      )}
        </>,
        document.body
      )}
    </>
  );
}
