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
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Spara Byggliggaren på hemskärmen"
            className={`fixed inset-0 z-[2147483646] flex justify-center bg-black/60 p-3 ${
              isIOS() ? "items-start pt-6" : "items-end sm:items-center"
            }`}
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-2xl bg-card border border-border shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-primary/10 text-primary p-2">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-semibold leading-tight">Lägg till appen på hemskärmen</p>
                    <p className="text-xs text-muted-foreground">Tar 10 sekunder – ingen App Store behövs</p>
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

              <div className="px-5 pb-5 space-y-4">
                {/* Plattformsspecifika steg – bara det som gäller just den här telefonen */}
                {(isIOS() || !isAndroid()) && (
                  <div className={isIOS() ? "" : "rounded-xl border border-border p-3"}>
                    {!isIOS() && (
                      <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                        <Apple className="h-4 w-4" /> iPhone / iPad (Safari)
                      </div>
                    )}
                    <ol className="space-y-3">
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                          1
                        </span>
                        <span className="text-sm leading-snug">
                          Tryck på{" "}
                          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 align-middle font-medium text-foreground">
                            <Share className="h-4 w-4" /> Dela
                          </span>{" "}
                          {isIOS() ? "längst ner i Safari" : "i Safari"}
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                          2
                        </span>
                        <span className="text-sm leading-snug">
                          Skrolla ner och välj{" "}
                          <strong className="text-foreground">Lägg till på hemskärmen</strong>
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                          3
                        </span>
                        <span className="text-sm leading-snug">
                          Tryck <strong className="text-foreground">Lägg till</strong> – klart, ikonen ligger på
                          hemskärmen
                        </span>
                      </li>
                    </ol>
                  </div>
                )}

                {(isAndroid() || (!isIOS() && !isAndroid())) && (
                  <div className={isAndroid() ? "" : "rounded-xl border border-border p-3"}>
                    {!isAndroid() && (
                      <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                        <Chrome className="h-4 w-4" /> Android (Chrome)
                      </div>
                    )}
                    <ol className="space-y-3">
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                          1
                        </span>
                        <span className="text-sm leading-snug">
                          Tryck på{" "}
                          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 align-middle font-medium text-foreground">
                            <MoreVertical className="h-4 w-4" /> menyn
                          </span>{" "}
                          uppe till höger i Chrome
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                          2
                        </span>
                        <span className="text-sm leading-snug">
                          Välj <strong className="text-foreground">Installera app</strong> eller{" "}
                          <strong className="text-foreground">Lägg till på startskärmen</strong>
                        </span>
                      </li>
                    </ol>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Okej, jag gör det nu
                </button>
                <p className="text-center text-xs text-muted-foreground">
                  Gratis och ingår i priset – fungerar direkt i telefonen.
                </p>
              </div>
            </div>

            {isIOS() && (
              <div className="pointer-events-none fixed inset-x-0 bottom-2 flex flex-col items-center gap-1">
                <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-lg">
                  Dela-knappen finns här nere
                </span>
                <svg width="28" height="34" viewBox="0 0 34 44" fill="none" className="animate-bounce drop-shadow-lg">
                  <path
                    d="M17 4 L17 34 M17 34 L6 22 M17 34 L28 22"
                    stroke="currentColor"
                    className="text-primary"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            )}
          </div>,

          document.body
        )}

    </>
  );
}
