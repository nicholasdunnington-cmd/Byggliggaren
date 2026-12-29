import { lazy, Suspense, useEffect } from "react";
import { applyNativeAppChrome, readAppMode } from "@/lib/app-mode";
import { CHECKOUT_INTENT_EVENT, onCheckoutNotification, rememberCheckoutIntent } from "@/lib/app-checkout-notification";
import { TriangleAlert, RefreshCw, Home } from "lucide-react";
import logo from "@/assets/logo.webp";
import pizzaLogo from "@/assets/pizza-logo.webp";
import loggenIcon from "@/assets/personalloggen-icon.png.asset.json";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmHost } from "@/components/ConfirmHost";
import { CouponNotice } from "@/components/CouponNotice";
import { supabase } from "@/integrations/supabase/client";
import { trackPageView, initClickTracking } from "@/lib/tracker";
import { initErrorReporter, reportError } from "@/lib/error-reporter";
import { installFriendlyToastErrors } from "@/lib/friendly-toast";
import { registerServiceWorker } from "@/lib/register-sw";
import { InstallAppPrompt } from "@/components/InstallAppPrompt";
import { AppSplash } from "@/components/AppSplash";
import { WebAppStoreNotice } from "@/components/WebAppStoreNotice";
import { AppBrowserLoginListener } from "@/components/AppBrowserLoginListener";
import { AppLinkListener } from "@/components/AppLinkListener";
import { trackLoginConversion, trackSignupConversion, loadGoogleTag } from "@/lib/gtag";
import { CookieConsent } from "@/components/CookieConsent";

import { getSiteBrand } from "@/lib/site-brand";
import { entreprenadkollRootHead, getIsEntreprenadkollSite, getIsEntreprenadkollLegalSite } from "@/lib/entreprenadkoll-site";
import { isEntreprenadkollPath } from "@/lib/entreprenadkoll-host";
import appCss from "../styles.css?url";

// Install before React renders: a split module graph can crash before effects run.
initErrorReporter();
installFriendlyToastErrors();

const PizzaNotFoundLinks = lazy(() => import("@/components/pizza/PizzaNotFoundLinks").then((m) => ({ default: m.PizzaNotFoundLinks })));

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Sidan kunde inte hittas</h2>
        <p className="mt-2 text-base text-muted-foreground">
          Länken kan vara bruten eller så har sidan flyttats. Kontrollera adressen eller gå tillbaka till startsidan.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Till startsidan
          </Link>
          <Link
            to="/funktion"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Så fungerar det
          </Link>
        </div>
        <Suspense fallback={null}><PizzaNotFoundLinks /></Suspense>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  useEffect(() => {
    void reportError({
      message: error?.message || "Route error",
      stack: error?.stack ?? null,
      source: "route.errorComponent",
      reason: error?.name ?? null,
    });
  }, [error]);
  const router = useRouter();

  // Appskalet: luft för statusraden och app-känsla. Vanliga webbläsare påverkas inte.
  useEffect(() => { applyNativeAppChrome(document, readAppMode().native); }, []);
  const brand = getSiteBrand();
  const isPizza = brand === "pizza";
  const isLoggen = brand === "personalloggen";
  const mail = isLoggen ? "info@restaurangboken.se" : isPizza ? "info@pizzaregistret.se" : "info@byggliggaren.com";

  return (
    <div className={`${isPizza ? "theme-pizza " : isLoggen ? "theme-loggen " : ""}flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10`}>
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <img
            src={isLoggen ? loggenIcon.url : isPizza ? pizzaLogo : logo}
            alt={isLoggen ? "restaurangboken.se" : isPizza ? "Pizzaregistret" : "Byggliggaren"}
            width={64}
            height={64}
            className={isPizza || isLoggen ? "h-16 w-16 rounded-full object-contain" : "h-12 w-12 rounded-lg object-contain"}
          />
          {isPizza && <p className="mt-2 text-sm font-semibold text-primary">Personalliggaren för Pizzerior</p>}
          {isLoggen && <p className="mt-2 text-sm font-semibold text-primary">restaurangboken.se</p>}
          <div className="mt-5 inline-flex h-14 w-14 items-center justify-center rounded-full border border-border bg-card">
            <TriangleAlert className={isPizza || isLoggen ? "h-7 w-7 text-primary" : "h-7 w-7 text-brand-accent"} aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
            Tillfälligt tekniskt fel
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Det gick inte att ladda sidan just nu. Felet är oftast tillfälligt –
            försök igen om en stund. Problemet kvarstår? Hör av dig till vår
            support så hjälper vi dig direkt.{isPizza ? " Personalliggaren och alla incheckningar i din pizzeria är sparade." : isLoggen ? " Schemat, personalliggaren och alla incheckningar är sparade." : ""}
          </p>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Försök igen
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Till startsidan
          </a>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground/70">
          Behöver du hjälp? Kontakta oss på{" "}
          <a href={`mailto:${mail}`} className="font-medium underline underline-offset-2 hover:text-foreground">
            {mail}
          </a>
        </p>
      </div>
    </div>
  );
}

const PIZZA_ROOT_DESC = "Personalliggare för pizzeria, pizzerior och pizza – första månaden gratis, sedan 299 kr/mån. App eller iPad, obegränsat antal anställda, 22 språk.";
const LOGGEN_ROOT_DESC = "Schemaläggning, tiduppföljning och personalliggare för caféer och restauranger. Första månaden gratis, sedan 849 kr/mån. Möter Skatteverkets krav.";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Entreprenadkolls egna sidor avgör utseendet även i förhandsvisningen, där domänen inte kan göra det.
  loader: ({ location }) => ({ brand: getSiteBrand(), isEntreprenadkoll: getIsEntreprenadkollSite() || isEntreprenadkollPath(location.pathname) || ((location.pathname === "/gdpr" || location.pathname === "/terms" || location.pathname === "/blogg" || location.pathname.startsWith("/blogg/") || location.pathname === "/funktion") && getIsEntreprenadkollLegalSite(new URLSearchParams(location.searchStr).get("site") ?? undefined)) }),
  head: ({ loaderData }) => loaderData?.isEntreprenadkoll ? {
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      ...entreprenadkollRootHead.meta,
    ],
    links: [{ rel: "stylesheet", href: appCss }, ...entreprenadkollRootHead.links],
  } : ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "author", content: loaderData?.brand === "personalloggen" ? "restaurangboken.se" : loaderData?.brand === "pizza" ? "Pizzaregistret" : "Byggliggaren" },
      { name: "robots", content: "index, follow" },
      { name: "google-site-verification", content: "uzwUV1mXMKYteAteJhB3HWiHI-7Bn4Acpb_HtDnQAaQ" },
      { name: "msvalidate.01", content: "46954DEB6A50F7D2A64A5937604C8053" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: loaderData?.brand === "personalloggen" ? "restaurangboken.se" : loaderData?.brand === "pizza" ? "Pizzaregistret" : "Byggliggaren" },
      { property: "og:locale", content: "sv_SE" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: loaderData?.brand === "personalloggen" ? "#788873" : loaderData?.brand === "pizza" ? "#1f4a36" : "#0f172a" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: loaderData?.brand === "personalloggen" ? "Restaurangboken" : loaderData?.brand === "pizza" ? "Pizzaregistret" : "Byggliggaren" },
      ...(loaderData?.brand === "personalloggen" ? [
      { title: "Schema, tid & personalliggare för caféer | restaurangboken.se" },
      { property: "og:title", content: "Schema, tid & personalliggare för caféer | restaurangboken.se" },
      { name: "twitter:title", content: "Schema, tid & personalliggare för caféer | restaurangboken.se" },
      { name: "description", content: LOGGEN_ROOT_DESC },
      { property: "og:description", content: LOGGEN_ROOT_DESC },
      { name: "twitter:description", content: LOGGEN_ROOT_DESC },
      ] : loaderData?.brand === "pizza" ? [
      { title: "Personalliggare pizzeria & pizzerior | Pizzaregistret" },
      { property: "og:title", content: "Personalliggare pizzeria & pizzerior | Pizzaregistret" },
      { name: "twitter:title", content: "Personalliggare pizzeria & pizzerior | Pizzaregistret" },
      { name: "description", content: PIZZA_ROOT_DESC },
      { property: "og:description", content: PIZZA_ROOT_DESC },
      { name: "twitter:description", content: PIZZA_ROOT_DESC },
      ] : [
      { title: "Elektronisk personalliggare för bygg | Byggliggaren" },
      { property: "og:title", content: "Elektronisk personalliggare för bygg | Byggliggaren" },
      { name: "twitter:title", content: "Elektronisk personalliggare för bygg | Byggliggaren" },
      { name: "description", content: "Elektronisk personalliggare med QR-incheckning i mobilen. App och webb ingår, 22 språk. Möter Skatteverkets krav. 299 kr/mån per projekt (exkl. moms)." },
      { property: "og:description", content: "Elektronisk personalliggare med QR-incheckning i mobilen. App och webb ingår, 22 språk. Möter Skatteverkets krav. 299 kr/mån per projekt (exkl. moms)." },
      { name: "twitter:description", content: "Elektronisk personalliggare med QR-incheckning i mobilen. App och webb ingår, 22 språk. Möter Skatteverkets krav. 299 kr/mån per projekt (exkl. moms)." },
      ]),

    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // Restaurangbokens typsnitt (Manrope rubriker, Inter brödtext) – laddas via link, aldrig @import av URL.
      ...(loaderData?.brand === "personalloggen" ? [
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" as const },
        { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap" },
      ] : []),
      // Förbered anslutningar tidigt så inloggning/data och statistik startar snabbare.
      { rel: "preconnect", href: "https://laxqosanfzhutpyqnswl.supabase.co", crossOrigin: "anonymous" },
      { rel: "dns-prefetch", href: "https://laxqosanfzhutpyqnswl.supabase.co" },
      { rel: "dns-prefetch", href: "https://www.googletagmanager.com" },
      ...(loaderData?.brand === "personalloggen"
        ? [
            // restaurangboken.se – egen ikon, påverkar inte Byggliggaren eller Pizzaregistret.
            { rel: "icon", type: "image/x-icon", href: "/personalloggen-favicon.ico" },
            { rel: "shortcut icon", type: "image/x-icon", href: "/personalloggen-favicon.ico" },
            { rel: "icon", type: "image/png", sizes: "16x16", href: "/personalloggen-favicon-16.png" },
            { rel: "icon", type: "image/png", sizes: "32x32", href: "/personalloggen-favicon-32.png" },
            { rel: "icon", type: "image/png", sizes: "48x48", href: "/personalloggen-favicon-48.png" },
            { rel: "icon", type: "image/png", sizes: "192x192", href: "/personalloggen-icon-192.png" },
            { rel: "apple-touch-icon", sizes: "180x180", href: "/personalloggen-apple-touch-icon.png" },
          ]
        : loaderData?.brand === "pizza"
        ? [
            // Pizzaregistret – egen ikon, påverkar inte Byggliggaren.
            { rel: "icon", type: "image/x-icon", href: "/pizza-favicon.ico" },
            { rel: "shortcut icon", type: "image/x-icon", href: "/pizza-favicon.ico" },
            { rel: "icon", type: "image/png", sizes: "16x16", href: "/pizza-favicon-16.png" },
            { rel: "icon", type: "image/png", sizes: "32x32", href: "/pizza-favicon-32.png" },
            { rel: "icon", type: "image/png", sizes: "48x48", href: "/pizza-favicon-48.png" },
            { rel: "icon", type: "image/png", sizes: "192x192", href: "/pizza-icon-192.png" },
            { rel: "apple-touch-icon", sizes: "180x180", href: "/pizza-apple-touch-icon.png" },
          ]
        : [
          { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
          { rel: "shortcut icon", type: "image/x-icon", href: "/favicon.ico" },
          { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16.png" },
          { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png" },
          { rel: "icon", type: "image/png", sizes: "48x48", href: "/favicon-48.png" },
          { rel: "icon", type: "image/png", sizes: "192x192", href: "/icon-192.png" },
          { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
          ]),

      // AI-agenter hittar sajtens AI-beskrivning direkt från sidhuvudet (pizzadomäner saknar llms.txt).
      ...(loaderData?.brand === "pizza" ? [] : [{ rel: "alternate", type: "text/markdown", href: "/llms.txt", title: "AI-sammanfattning" }]),

      { rel: "manifest", href: loaderData?.brand === "personalloggen" ? "/personalloggen.webmanifest" : loaderData?.brand === "pizza" ? "/pizza.webmanifest" : "/site.webmanifest" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(loaderData?.brand === "personalloggen" ? {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "restaurangboken.se",
          url: "https://restaurangboken.se",
          email: "info@restaurangboken.se",
          logo: "https://restaurangboken.se/personalloggen-icon-512.png",
          description: LOGGEN_ROOT_DESC,
        } : loaderData?.brand === "pizza" ? {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Pizzaregistret",
          url: "https://pizzaregistret.se",
          email: "info@pizzaregistret.se",
          logo: "https://pizzaregistret.se/pizza-icon-512.png",
          description: PIZZA_ROOT_DESC,
        } : {
          "@context": "https://schema.org",
          "@type": "Organization",
          "@id": "https://byggliggaren.com/#organization",
          name: "Byggliggaren",
          legalName: "Valverick AB",
          alternateName: ["Personalliggare.io", "Personalliggare"],
          url: "https://byggliggaren.com",
          email: "info@byggliggaren.com",
          identifier: { "@type": "PropertyValue", propertyID: "Organisationsnummer", value: "559573-1869" },
          sameAs: ["https://personalliggare.io", "https://www.personalliggare.io"],
          description:
            "Elektronisk personalliggare för byggbranschen. QR-incheckning i mobilen, app och webb ingår, 22 språk. Möter Skatteverkets krav. 299 kr/mån per projekt (exkl. moms).",
        }),
      },
      // Google tag (gtag.js) laddas efter första målningen (se RootComponent)
      // så att den inte konkurrerar med sidans innehåll vid laddning.

    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent as never,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { isEntreprenadkoll } = Route.useLoaderData();
  const router = useRouter();

  // Appskalet: luft för statusraden och app-känsla. Vanliga webbläsare påverkas inte.
  useEffect(() => { applyNativeAppChrome(document, readAppMode().native); }, []);

  // Appskalet: tryck på telefonens påminnelse öppnar arbetsplatsens stämpelsida; knappen "Checka ut" gör utcheckningen där.
  useEffect(() => {
    if (!readAppMode().native) return;
    return onCheckoutNotification(({ token, employeeId, checkout }) => {
      if (checkout) rememberCheckoutIntent({ token, employeeId, at: Date.now() });
      void router.navigate({ to: "/checkin/$token", params: { token } }).then(() => window.dispatchEvent(new Event(CHECKOUT_INTENT_EVENT)));
    });
  }, [router]);

  useEffect(() => {
    // Konvertering mäts först när användaren är i inloggat läge.
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        trackSignupConversion(data.session.user);
        trackLoginConversion(data.session.user.id);
        void trackPageView(window.location.pathname, true);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN") {
        void supabase.rpc("claim_project_invites");
        if (session) {
          // Huvudkonvertering: nyregistrerad användare.
          trackSignupConversion(session.user);
          trackLoginConversion(session.user.id);
          // Defer until the auth callback has released its session lock.
          window.setTimeout(() => void trackPageView(window.location.pathname, true), 0);
        }
      }
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });

    return () => subscription.unsubscribe();
  }, [router, queryClient]);


  // Google tag laddas när webbläsaren är ledig (eller vid första interaktion),
  // och bara om besökaren får mätas (samtycke/region).
  useEffect(() => {
    if (typeof window === "undefined") return;
    let loaded = false;
    const load = () => {
      if (loaded) return;
      loaded = true;
      void loadGoogleTag();
      cleanup();
    };
    const events: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "scroll"];
    const cleanup = () => events.forEach((e) => window.removeEventListener(e, load));
    events.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    const idle =
      (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
        .requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 2000));
    idle(load, { timeout: 4000 });
    return cleanup;
  }, []);

  // Egen spårning och service worker startas också efter första målningen.
  useEffect(() => {
    const start = () => {
      initClickTracking();
      registerServiceWorker();
      void trackPageView(window.location.pathname);
    };
    const idle =
      (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
        .requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
    idle(start, { timeout: 2000 });
    const unsub = router.subscribe("onResolved", ({ toLocation }) => {
      void trackPageView(toLocation.pathname);
    });
    return () => unsub();
  }, [router]);


  // In installed PWA (standalone display mode) open on the login page,
  // not the marketing landing. The app is primarily used to sign in and
  // manage projects — the marketing site is for browsers.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      readAppMode().installed;
    if (!standalone) return;
    const path = window.location.pathname;
    // Only redirect from the marketing landing; leave deep links (e.g.
    // /checkin/:token, /projects/...) alone.
    if (path === "/" || path === "") {
      void supabase.auth
        .getSession()
        .then(({ data }) => {
          void router.navigate({ to: data.session ? "/projekt" : "/login", replace: true });
        })
        .catch(() => {
          void router.navigate({ to: "/login", replace: true });
        });
    }
  }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
      {!isEntreprenadkoll && <WebAppStoreNotice />}
      <Outlet />
      <AppBrowserLoginListener />
      <AppLinkListener />
      <Toaster />
      <ConfirmHost />
      {!isEntreprenadkoll && <InstallAppPrompt />}
      {!isEntreprenadkoll && <CouponNotice />}
      <CookieConsent />

      {!isEntreprenadkoll && <AppSplash />}
    </QueryClientProvider>
  );
}
