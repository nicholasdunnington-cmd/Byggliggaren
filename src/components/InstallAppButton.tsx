import { getSiteBrand } from "@/lib/site-brand";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Smartphone,
  Share,
  MoreVertical,
  X,
  Apple,
  Chrome,
  Menu,
  Globe,
  Copy,
  Check,
} from "lucide-react";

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

type Browser = "safari" | "chrome" | "firefox" | "edge" | "samsung" | "other";

function detectBrowser(): Browser {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/EdgiOS|Edg/i.test(ua)) return "edge";
  if (/FxiOS|Firefox/i.test(ua)) return "firefox";
  if (/CriOS|Chrome/i.test(ua)) return "chrome";
  if (/Safari/i.test(ua)) return "safari";
  return "other";
}

function browserLabel(b: Browser): string {
  switch (b) {
    case "safari":
      return "Safari";
    case "chrome":
      return "Chrome";
    case "firefox":
      return "Firefox";
    case "edge":
      return "Edge";
    case "samsung":
      return "Samsung Internet";
    default:
      return "din webbläsare";
  }
}

type Variant = "primary" | "outline" | "ghost" | "inline";
type Size = "sm" | "default";

const sizes: Record<Size, { pad: string; text: string; circle: string; icon: string; gap: string }> = {
  sm: { pad: "px-4 py-2", text: "text-sm", circle: "h-7 w-7", icon: "h-3.5 w-3.5", gap: "gap-2" },
  default: { pad: "pl-2 pr-6 py-2", text: "text-base", circle: "h-9 w-9", icon: "h-4 w-4", gap: "gap-3" },
};

// Helper component that renders a numbered list of steps.
function Steps({ items }: { items: ReactNode[] }) {
  let n = 1;
  return (
    <ol className="space-y-3">
      {items.map((c, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
            {n++}
          </span>
          <span className="text-sm leading-snug">{c}</span>
        </li>
      ))}
    </ol>
  );
}

function Pill({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 align-middle font-medium text-foreground">
      {icon}
      {children}
    </span>
  );
}

function SectionCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium">
        {icon}
        {title}
      </div>
      {children}
    </div>
  );
}

export function InstallAppButton({
  variant = "primary",
  size = "sm",
  label = "Installera appen",
  className = "",
  block = false,
  unstyled = false,
}: {
  variant?: Variant;
  size?: Size;
  label?: string;
  className?: string;
  /** Sträck knappen till hela bredden och vänsterjustera texten. */
  block?: boolean;
  /** Hoppa över all inbyggd knappstyling – används t.ex. i dropdown-menyer. */
  unstyled?: boolean;
}) {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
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

  async function copyLink() {
    const url = typeof window !== "undefined" ? window.location.href : (getSiteBrand() === "personalloggen" ? "https://restaurangboken.se" : getSiteBrand() === "pizza" ? "https://pizzaregistret.se" : "https://byggliggaren.com");
    try {
      await navigator.clipboard?.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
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

  // Plattform + webbläsare för att visa rätt instruktion
  const ios = isIOS();
  const android = isAndroid();
  const browser = detectBrowser();
  const isDesktop = !ios && !android;
  const iosNonSafari = ios && (browser === "chrome" || browser === "firefox" || browser === "edge");
  const iosSafari = ios && !iosNonSafari;

  // Android webbläsar-beroende steg
  const androidSteps: ReactNode[] = (() => {
    if (browser === "samsung") {
      return [
        <span key="1">
          Tryck på <Pill icon={<Menu className="h-4 w-4" />}>menyn</Pill> (tre streck) i Samsung Internet.
        </span>,
        <span key="2">
          Välj <strong className="text-foreground">Lägg till på startskärmen</strong> eller{" "}
          <strong className="text-foreground">Installera webbapp</strong>.
        </span>,
      ];
    }
    if (browser === "firefox") {
      return [
        <span key="1">
          Tryck på <Pill icon={<MoreVertical className="h-4 w-4" />}>menyn</Pill> uppe till höger i Firefox.
        </span>,
        <span key="2">
          Välj <strong className="text-foreground">Lägg till på startskärmen</strong>.
        </span>,
      ];
    }
    // Chrome / Edge / övriga Chromium-baserade
    return [
      <span key="1">
        Tryck på <Pill icon={<MoreVertical className="h-4 w-4" />}>menyn</Pill> uppe till höger i{" "}
        {browserLabel(browser)}.
      </span>,
      <span key="2">
        Välj <strong className="text-foreground">Installera app</strong> eller{" "}
        <strong className="text-foreground">Lägg till på startskärmen</strong>.
      </span>,
    ];
  })();

  const androidIcon =
    browser === "chrome" ? <Chrome className="h-4 w-4" /> : <Globe className="h-4 w-4" />;

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={unstyled ? className : `${base} ${block ? "w-full justify-start" : ""} ${variants[variant]} ${className}`}
      >
        {unstyled ? (
          label
        ) : (
          <>
            <span className={`inline-flex shrink-0 items-center justify-center rounded-full ${circleCls} ${s.circle}`}>
              <Smartphone className={s.icon} />
            </span>
            {block ? <span className="min-w-0 flex-1 text-left">{label}</span> : label}
          </>
        )}
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={getSiteBrand() === "personalloggen" ? "Spara restaurangboken.se på hemskärmen" : getSiteBrand() === "pizza" ? "Spara Pizzaregistret på hemskärmen" : "Spara Byggliggaren på hemskärmen"}
            className={`${getSiteBrand() === "personalloggen" ? "theme-loggen " : getSiteBrand() === "pizza" ? "theme-pizza " : ""}fixed inset-0 z-[2147483646] flex justify-center bg-black/60 p-3 ${
              iosSafari ? "items-start pt-6" : "items-end sm:items-center"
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
                {/* iPhone / iPad i Safari */}
                {(iosSafari || isDesktop) && (
                  <div className={iosSafari ? "" : "rounded-xl border border-border p-3"}>
                    {isDesktop && (
                      <SectionCard icon={<><Apple className="h-4 w-4" /> iPhone / iPad (Safari)</>} title="">
                        <Steps
                          items={[
                            <span key="1">
                              Öppna sidan i <strong className="text-foreground">Safari</strong> på din iPhone
                              och tryck på <Pill icon={<Share className="h-4 w-4" />}>Dela</Pill> längst ner.
                            </span>,
                            <span key="2">
                              Skrolla ner och välj{" "}
                              <strong className="text-foreground">Lägg till på hemskärmen</strong>.
                            </span>,
                            <span key="3">
                              Tryck <strong className="text-foreground">Lägg till</strong> – klart, ikonen
                              ligger på hemskärmen.
                            </span>,
                          ]}
                        />
                      </SectionCard>
                    )}
                    {iosSafari && (
                      <Steps
                        items={[
                          <span key="1">
                            Tryck på <Pill icon={<Share className="h-4 w-4" />}>Dela</Pill> längst ner i Safari.
                          </span>,
                          <span key="2">
                            Skrolla ner och välj{" "}
                            <strong className="text-foreground">Lägg till på hemskärmen</strong>.
                          </span>,
                          <span key="3">
                            Tryck <strong className="text-foreground">Lägg till</strong> – klart, ikonen ligger
                            på hemskärmen.
                          </span>,
                        ]}
                      />
                    )}
                  </div>
                )}

                {/* iPhone / iPad i Chrome, Firefox eller Edge – måste använda Safari */}
                {iosNonSafari && (
                  <div className="rounded-xl border border-border p-3 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      {browser === "chrome" ? <Chrome className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
                      Du använder {browserLabel(browser)} på iPhone
                    </div>
                    <p className="text-sm leading-snug">
                      Appen kan bara installeras från <strong className="text-foreground">Safari</strong> på
                      iPhone – andra webbläsare lägger bara till en vanlig bokmärkeslänk. Öppna sidan i Safari
                      så installationen blir rätt.
                    </p>
                    <Steps
                      items={[
                        <span key="1">
                          Öppna <strong className="text-foreground">Safari</strong> och gå till{" "}
                          <strong className="text-foreground">{getSiteBrand() === "personalloggen" ? "restaurangboken.se" : getSiteBrand() === "pizza" ? "pizzaregistret.se" : "byggliggaren.com"}</strong>.
                        </span>,
                        <span key="2">
                          Tryck på <Pill icon={<Share className="h-4 w-4" />}>Dela</Pill> och välj{" "}
                          <strong className="text-foreground">Lägg till på hemskärmen</strong>.
                        </span>,
                      ]}
                    />
                    <button
                      type="button"
                      onClick={copyLink}
                      className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? "Länk kopierad" : "Kopiera länken till Safari"}
                    </button>
                  </div>
                )}

                {/* Android */}
                {(android || isDesktop) && (
                  <div className={android ? "" : "rounded-xl border border-border p-3"}>
                    {isDesktop ? (
                      <SectionCard
                        icon={<><androidIcon.type className="h-4 w-4" /> Android (Chrome)</>}
                        title=""
                      >
                        <Steps
                          items={[
                            <span key="1">
                              Tryck på <Pill icon={<MoreVertical className="h-4 w-4" />}>menyn</Pill> uppe till
                              höger i Chrome.
                            </span>,
                            <span key="2">
                              Välj <strong className="text-foreground">Installera app</strong> eller{" "}
                              <strong className="text-foreground">Lägg till på startskärmen</strong>.
                            </span>,
                          ]}
                        />
                      </SectionCard>
                    ) : (
                      <>
                        <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                          {androidIcon}
                          {browserLabel(browser)} på Android
                        </div>
                        <Steps items={androidSteps} />
                      </>
                    )}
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

            {/* Peka ner mot Dela-knappen – bara på iPhone i Safari där den faktiskt syns */}
            {iosSafari && (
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
