import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, Languages, QrCode, LogIn } from "lucide-react";

import { SwedishCityTicker } from "@/components/SwedishCityTicker";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { QrScanButton } from "@/components/QrScanButton";
import { AppLoadingMark } from "@/components/AppLoadingMark";
import { LANGUAGES, RTL_LANGS, detectLang, type Lang } from "@/lib/checkin-i18n";
import { LOGIN_DICTS } from "@/lib/login-i18n";
import { setPostLoginIntent, resolvePostLoginTarget, readPostLoginIntent } from "@/lib/post-login-redirect";
import { toast } from "sonner";
import { trackRegistrationIntent } from "@/lib/gtag";
import { getSiteBrand, readPreviewSite } from "@/lib/site-brand";
import { PizzaHeader, PizzaFooter } from "@/components/pizza/PizzaLanding";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLanding";
import type { LoginDict } from "@/lib/login-i18n";
import { emailLoginRedirect, restaurantLinkError } from "@/lib/login-callback";
import { restaurantShareMeta } from "@/lib/restaurant-share";
import { PasswordLogin } from "@/components/PasswordLogin";
import { useAppMode } from "@/lib/app-mode";
import { requestIsNativeApp } from "@/lib/app-mode-request";
import { appleSignInReady } from "@/lib/app-identity";
import { AppLoginScreen } from "@/components/AppLoginScreen";
import { appBrowserLoginAvailable, startAppBrowserLogin } from "@/lib/app-browser-login";
import { workerDict } from "@/lib/worker-i18n";
import appleWhite from "@/assets/apple-login-white.svg.asset.json";
import appleBlack from "@/assets/apple-login-black.svg.asset.json";

// Pizzaregistret: samma inloggning, egna ord. Påverkar inte Byggliggaren.
function pizzaDict(t: LoginDict, lang: Lang): LoginDict {
  if (lang === "sv") {
    return {
      ...t,
      subtitle: "Saknar du konto? Använd samma knappar nedan – du registreras automatiskt. 299 kr/månad per verksamhet (exkl. moms).",
      bullets: ["Möter Skatteverkets krav", "Obegränsat antal anställda", "299 kr/månad per verksamhet (exkl. moms)", "Ingen bindningstid"],
      perProjectMonth: "/mån per verksamhet",
      loginSectionTitle: "Registrera & administrera verksamhet",
      checkinSectionTitle: "Checka in / ut på jobbet",
      loginSectionSubtitle: "För verksamhetsansvarig – registrera dig & logga in för att hantera verksamheten.",
      checkinSectionSubtitle: "För anställda – skanna QR-koden på incheckningsskylten för in- och utcheckning.",
      scanHint: "För anställda: skanna QR-koden på incheckningsskylten",
    };
  }
  // Övriga språk: aldrig byggtexter (ID06, projekt, byggherre) på Pizzaregistret.
  return {
    ...t,
    subtitle: "No account? Use the same buttons below – you are registered automatically. First month free, then 299 SEK/month per business (excl. VAT).",
    bullets: ["Meets the Swedish Tax Agency's requirements", "Unlimited employees", "First month free – then 299 SEK/month per business (excl. VAT)", "Cancel anytime"],
    perProjectMonth: "/month per business",
    loginSectionTitle: "Register & manage your business",
    loginSectionSubtitle: "For managers – register & sign in to manage your pizzeria.",
    checkinSectionTitle: "Check in / out at work",
    checkinSectionSubtitle: "For staff – scan the QR code on the check-in sign to check in and out.",
    scanHint: "For staff: scan the QR code on the check-in sign",
  };
}

// restaurangboken.se: samma inloggning, egna ord. Påverkar inte Byggliggaren eller Pizzaregistret.
function loggenDict(t: LoginDict, lang: Lang): LoginDict {
  if (lang === "sv") {
    return {
      ...t,
      subtitle: "Saknar du konto? Använd samma knappar nedan – du registreras automatiskt. Första månaden gratis, därefter 849 kr/månad (exkl. moms) för upp till tre verksamhetsställen.",
      bullets: ["Schema, tid och personalliggare i samma tjänst", "Obegränsat antal anställda", "Första månaden gratis – därefter 849 kr/mån (exkl. moms)", "Ingen bindningstid"],
      perProjectMonth: "/mån per verksamhet",
      loginSectionTitle: "Registrera & administrera verksamhet",
      checkinSectionTitle: "Checka in / ut på jobbet",
      loginSectionSubtitle: "För verksamhetsansvarig – registrera dig & logga in för att hantera verksamheten.",
      checkinSectionSubtitle: "För anställda – skanna QR-koden på incheckningsskylten för in- och utcheckning.",
      scanHint: "För anställda: skanna QR-koden på incheckningsskylten",
    };
  }
  // Övriga språk: aldrig byggtexter (ID06, 299 kr, projekt) på Restaurangboken.
  return {
    ...t,
    subtitle: "No account? Use the same buttons below – you are registered automatically. First month free, then 849 SEK/month (excl. VAT) for up to three locations.",
    bullets: ["Schedule, time and staff register in one service", "Unlimited employees", "First month free – then 849 SEK/month (excl. VAT)", "No lock-in period"],
    perProjectMonth: "/month per business",
    loginSectionTitle: "Register & manage your business",
    loginSectionSubtitle: "For managers – register & sign in to manage your café or restaurant.",
    checkinSectionTitle: "Check in / out at work",
    checkinSectionSubtitle: "For staff – scan the QR code on the check-in sign to check in and out.",
    scanHint: "For staff: scan the QR code on the check-in sign",
  };
}

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { next?: "fortnox" } =>
    search.next === "fortnox" ? { next: "fortnox" } : {},
  loader: () => ({ brand: getSiteBrand(), nativeApp: requestIsNativeApp() }),
  head: ({ loaderData }) => ({
    meta:
      loaderData?.brand === "personalloggen"
        ? [
            { title: "Logga in eller registrera dig – restaurangboken.se" },
            { name: "description", content: "Logga in eller skapa konto för schema, tid och personalliggare till ditt café eller din restaurang." },
            { property: "og:title", content: "Logga in – restaurangboken.se" },
            { property: "og:description", content: "Logga in eller skapa konto för schema, tid och personalliggare." },
            { property: "og:type", content: "website" },
            { property: "og:url", content: "https://restaurangboken.se/login" },
            { name: "twitter:card", content: "summary_large_image" },
            ...restaurantShareMeta,
            { name: "robots", content: "noindex" },
          ]
        : loaderData?.brand === "pizza"
        ? [
            { title: "Logga in eller registrera dig – Pizzaregistret" },
            { name: "description", content: "Logga in eller skapa konto för pizzerians elektroniska personalliggare." },
            { property: "og:title", content: "Logga in – Pizzaregistret" },
            { property: "og:description", content: "Logga in eller skapa konto för pizzerians elektroniska personalliggare." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary" },
            { name: "robots", content: "noindex" },
          ]
        : [
            { title: "Logga in eller registrera dig – Byggliggaren" },
            { name: "description", content: "Logga in eller skapa konto gratis för din elektroniska personalliggare." },
            { property: "og:title", content: "Logga in eller registrera dig – Byggliggaren" },
            { property: "og:description", content: "Logga in eller skapa konto gratis för din elektroniska personalliggare." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary" },
            // Appskalet: innehållet får gå ut till skärmens kanter redan i första bilden.
            ...(loaderData?.nativeApp ? [{ name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" }] : []),
          ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  // Om Google-OAuth returnerar till /login (t.ex. i PWA) ligger tokens i hashen.
  // Visa spinner medan Supabase parsar dem så login-sidan inte blinkar till.
  // OBS: läs aldrig window i en useState-initializer – det ger hydration mismatch.
  const [redirecting, setRedirecting] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (/[#&](access_token|code|error)=/.test(window.location.hash)) setRedirecting(true);
  }, []);


  // Sparad app eller appskalet: ren inloggning utan säljtexter, priser och installationsknappar.
  const app = useAppMode();
  const { brand, nativeApp } = Route.useLoaderData();
  // Appskalet känns igen redan på servern, så appens inloggning visas direkt utan att webbens sida hinner synas.
  const isStandalone = app.ready ? app.installed : nativeApp;
  // Appskalet: Google loggas in i telefonens egen webbläsare ovanpå appen (äldre appversioner saknar den vägen).
  const [googleInApp, setGoogleInApp] = useState(false);
  useEffect(() => { setGoogleInApp(appBrowserLoginAvailable()); }, []);

  const [lang, setLang] = useState<Lang>("sv");
  useEffect(() => { setLang(detectLang()); }, []);
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("checkin-lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL_LANGS.includes(lang) ? "rtl" : "ltr";
  }, [lang]);
  const [previewSite, setPreviewSite] = useState<string | null>(null);
  useEffect(() => {
    setPreviewSite(readPreviewSite());
  }, []);
  const effectiveBrand = previewSite ?? brand;
  const isPizza = effectiveBrand === "pizza";
  const isLoggen = effectiveBrand === "personalloggen";
  const isConstruction = !isPizza && !isLoggen;
  const constructionSignup = !isStandalone;
  const brandName = isLoggen ? "Restaurangboken" : isPizza ? "Pizzaregistret" : "Byggliggaren";
  const t = isLoggen ? loggenDict(LOGIN_DICTS[lang], lang) : isPizza ? pizzaDict(LOGIN_DICTS[lang], lang) : LOGIN_DICTS[lang];

  useEffect(() => {
    if (!isLoggen) return;
    const error = restaurantLinkError(window.location.hash);
    if (!error) return;
    setLinkError(error);
    setRedirecting(false);
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }, [isLoggen]);

  // Läs "next" direkt ur URL:en i en effekt i stället för Route.useSearch().
  // Vid automatisk omdirigering (OAuth/PWA) kan routern redan ha lämnat /login
  // när komponenten renderas om – useSearch kraschar då internt (routeId).
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("next") === "fortnox") {
      setPostLoginIntent("fortnox");
    }
  }, []);

  const syncSessionAndOpenProjects = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return false;
    setLoading(false);
    setRedirecting(true);
    const target = await resolvePostLoginTarget();
    navigate({ ...target, replace: true } as never);
    return true;
  }, [navigate]);

  useEffect(() => {
    void syncSessionAndOpenProjects();
    // Om vi kom hit med OAuth-hash men Supabase aldrig lyckas parsa, släpp
    // spinnern efter 5 s så användaren inte sitter fast.
    const hasHash =
      typeof window !== "undefined" &&
      /[#&](access_token|code|error)=/.test(window.location.hash);
    const releaseTimer = hasHash
      ? window.setTimeout(() => setRedirecting(false), 5000)
      : null;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) {
        setLoading(false);
        setRedirecting(true);
        void resolvePostLoginTarget().then((target) => {
          navigate({ ...target, replace: true } as never);
        });
      }
    });
    return () => {
      if (releaseTimer) window.clearTimeout(releaseTimer);
      subscription.unsubscribe();
    };
  }, [navigate, syncSessionAndOpenProjects]);




  // I installerad PWA på iOS kan Google-OAuth öppnas i extern Safari.
  // När användaren återvänder: hämta sessionen på nytt och släpp loading-läget
  // så knapparna inte fastnar i "fryst" tillstånd. Detta behövs bara i PWA –
  // i webbläsaren körs popup/redirect på samma flik och egna visibility-lyssnare
  // riskerar att racea mot Googles `setSession`.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isStandalone) return;
    const recheck = async () => {
      const hasSession = await syncSessionAndOpenProjects();
      if (!hasSession) {
        setLoading(false);
      }
    };
    const onVisible = () => { if (document.visibilityState === "visible") recheck(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", recheck);
    window.addEventListener("pageshow", recheck);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", recheck);
      window.removeEventListener("pageshow", recheck);
    };
  }, [isStandalone, syncSessionAndOpenProjects]);

  async function onMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setLinkError(null);

    const wantsFortnox = readPostLoginIntent() === "fortnox";
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: emailLoginRedirect(window.location.origin, isLoggen ? "personalloggen" : isPizza ? "pizza" : "byggliggaren", wantsFortnox),
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    trackRegistrationIntent("email_link");
    setSent(true);
  }

  async function onOAuth(provider: "google" | "apple") {
    const providerName = provider === "apple" ? "Apple" : "Google";
    // Appskalet: både Google och Apple loggas in i telefonens egen webbläsare ovanpå appen. Google kräver det,
    // och för Apple finns då alltid en Klar-knapp tillbaka till appen om Apple visar ett fel.
    // Äldre appversioner utan den vägen: Google-knappen är dold och Apple går som förut.
    if (app.native && (provider === "google" || appBrowserLoginAvailable())) {
      if (!appBrowserLoginAvailable()) return;
      setLoading(true);
      window.setTimeout(() => setLoading(false), 3000);
      await trackRegistrationIntent(provider);
      try {
        await startAppBrowserLogin(provider, window.location.origin);
      } catch {
        setLoading(false);
        toast.error(`Kunde inte logga in med ${providerName}.`);
      }
      return;
    }
    setLoading(true);
    // Säkerhetsnät: om användaren avbryter Google-flödet (t.ex. stänger popup
    // eller extern Safari-flik) släpps knappen efter en stund så den kan tryckas
    // igen. På web hinner popup-flödet klart långt före detta.
    const releaseLoadingTimer = window.setTimeout(() => setLoading(false), 20000);
    await trackRegistrationIntent(provider);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri:
          readPostLoginIntent() === "fortnox"
            ? `${window.location.origin}/login?next=fortnox`
            : isLoggen
              ? `${window.location.origin}/login`
              : window.location.origin,
        // I PWA vill vi tvinga kontoval eftersom iOS ofta cachar fel konto;
        // i webbläsaren är det bättre UX att låta Google välja senast använda.
        ...(isStandalone && provider === "google" ? { extraParams: { prompt: "select_account" } } : {}),
      });
      if (result.error) {
        window.clearTimeout(releaseLoadingTimer);
        setLoading(false);
        toast.error(`Kunde inte logga in med ${providerName}.`);
        return;
      }
      if (result.redirected) return;
      const hasSession = await syncSessionAndOpenProjects();
      if (hasSession) {
        window.clearTimeout(releaseLoadingTimer);
        return;
      }
    } catch (err) {
      window.clearTimeout(releaseLoadingTimer);
      setLoading(false);
      toast.error(`Kunde inte logga in med ${providerName}.`);
    }
  }

  const onGoogle = () => { void onOAuth("google"); };

  if (redirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <AppLoadingMark label="Loggar in…" />
      </div>
    );
  }

  // Byggliggaren och Restaurangboken delar appens inloggning; Pizzaregistret har ingen app och behåller webbsidan.
  if (!isPizza && isStandalone) {
    return (
      <AppLoginScreen
        brand={isLoggen ? "personalloggen" : "byggliggaren"}
        showApple={appleSignInReady(effectiveBrand)}
        lang={lang}
        setLang={setLang}
        t={t}
        showGoogle={!app.native || googleInApp}
        loading={loading}
        sent={sent}
        email={email}
        setEmail={setEmail}
        linkError={linkError}
        onApple={() => { void onOAuth("apple"); }}
        onGoogle={onGoogle}
        onMagicLink={onMagicLink}
        onUseOtherEmail={() => setSent(false)}
        onPasswordSignedIn={syncSessionAndOpenProjects}
      />
    );
  }

  return (
    <div className={isPizza ? "theme-pizza min-h-screen flex flex-col bg-background text-foreground pb-10" : isLoggen ? "theme-loggen min-h-screen flex flex-col bg-background text-foreground pb-10" : "min-h-screen flex flex-col bg-background"}>
      {isLoggen ? <LoggenHeader /> : isPizza ? <PizzaHeader /> : <MarketingHeader minimal={isStandalone} />}

      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-4 md:py-8">
        {isStandalone ? null : (
          <div className="max-w-md mx-auto text-center">
            <h1 className="text-[1.35rem] md:text-3xl font-bold tracking-tight leading-[1.15]">
              <span className="inline-block">
                {constructionSignup ? (lang === "sv" ? `Kom igång med ${brandName}` : lang === "en" ? `Get started with ${brandName}` : t.loginSectionTitle) : t.loginSectionTitle}
              </span>
            </h1>

            {constructionSignup ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {isConstruction ? (lang === "sv" ? "299 kr/mån per projekt · exkl. moms · ingen bindningstid" : lang === "en" ? "299 SEK/month per project · excl. VAT · no lock-in period" : t.bullets[2]) : (
                  <>
                    <span className="block font-semibold text-primary">{lang === "sv" ? "Första månaden gratis" : "First month free"}</span>
                    {lang === "sv" ? (isLoggen ? "Sedan 849 kr/mån för upp till tre verksamhetsställen · exkl. moms · ingen bindningstid" : "Sedan 299 kr/mån per verksamhet · exkl. moms · ingen bindningstid") : (isLoggen ? "Then 849 SEK/month for up to three locations · excl. VAT · no lock-in period" : "Then 299 SEK/month per business · excl. VAT · no lock-in period")}
                  </>
                )}
                {lang === "sv" && <span className="mt-1 block text-xs">Inga kortuppgifter krävs för att komma igång · Klar på under 1 minut</span>}
              </p>
            ) : <ul className="mt-4 space-y-2.5 text-left text-sm md:text-base text-muted-foreground leading-snug">
              {t.bullets.slice(0, 3).map((b, i) => (
                <li key={i} className="flex items-start gap-3">
                  <MarketingCheck size="md" className={isPizza || isLoggen ? "bg-primary text-primary-foreground" : undefined} />
                  <span>{b}</span>
                </li>
              ))}
            </ul>}

            {!constructionSignup && <div className="mt-4 flex flex-col items-center gap-1">
              {isPizza ? <SwedishCityTicker prefix="Vi är aktiva på pizzerior i" /> : isLoggen ? <SwedishCityTicker prefix="Vi är aktiva på caféer och restauranger i" /> : <SwedishCityTicker />}
            </div>}
          </div>
        )}

        <div className="mt-6 max-w-md mx-auto">
          {linkError && <p role="alert" className="mb-4 text-sm text-destructive">{linkError}</p>}
          {sent ? (
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium text-foreground text-sm">{t.checkInbox}</p>
                  <p className="text-xs text-muted-foreground mt-1">{t.weSentTo(email)}</p>
                  <button
                    onClick={() => setSent(false)}
                    className="text-xs text-primary hover:underline mt-2 font-medium"
                  >
                    {t.useOtherEmail}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            constructionSignup ? (
              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    {isConstruction ? t.loginSectionSubtitle : lang === "sv" ? "Nytt eller befintligt konto – samma inloggning." : lang === "en" ? "New or existing account – sign in below." : t.loginSectionSubtitle}
                  </p>
                  <LanguageSelect lang={lang} setLang={setLang} />
                </div>
                <LoginControls loading={loading} onGoogle={onGoogle} onApple={appleSignInReady(effectiveBrand) ? () => { void onOAuth("apple"); } : undefined} appleLabel={workerDict(lang).apple} onMagicLink={onMagicLink} email={email} setEmail={setEmail} t={t} primaryGoogle />
                <div className="mt-5 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <MarketingCheck className={isConstruction ? undefined : "bg-primary text-primary-foreground"} />
                  <span>{t.bullets[0]}</span>
                </div>
                {isConstruction ? <section className="mt-5 border-t border-border pt-4" aria-label={t.checkinSectionTitle}>
                  <h2 className="flex items-center gap-2 text-sm font-semibold"><QrCode className="h-4 w-4" />{t.checkinSectionTitle}</h2>
                  <p className="mt-1 mb-3 text-sm text-muted-foreground">{lang === "sv" ? "Som arbetare behöver du inget konto. Skanna QR-koden på arbetsplatsens skylt." : lang === "en" ? "Workers do not need an account. Scan the QR code on the workplace sign." : t.checkinSectionSubtitle}</p>
                  <QrScanButton label={t.scanButton} dialogTitle={t.scanDialogTitle} aimHint={t.scanAimHint} cameraError={t.scanCameraError} noDetectorError={t.scanNoDetector} cameraInfo={t.scanCameraInfo} lang={lang} />
                </section> : <details className="mt-7 border-t border-border pt-4">
                  <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                    {lang === "sv" ? "Ska du checka in eller ut på jobbet?" : t.checkinSectionTitle}
                  </summary>
                  <div className="mt-3 space-y-3">
                    <p className="text-xs text-muted-foreground">{t.checkinSectionSubtitle}</p>
                    <QrScanButton label={t.scanButton} dialogTitle={t.scanDialogTitle} aimHint={t.scanAimHint} cameraError={t.scanCameraError} noDetectorError={t.scanNoDetector} cameraInfo={t.scanCameraInfo} lang={lang} />
                  </div>
                </details>}
              </div>
            ) : <div className="space-y-5">
              <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground text-background text-xs font-bold">1</span>
                    <LogIn className="h-5 w-5 shrink-0 text-foreground" />
                    <h2 className="text-base font-semibold text-foreground">{t.loginSectionTitle}</h2>
                  </div>
                  <LanguageSelect lang={lang} setLang={setLang} />
                </div>
                <p className="text-xs text-muted-foreground mb-3">{t.loginSectionSubtitle}</p>
                <LoginControls
                  loading={loading}
                  onGoogle={onGoogle}
                  onMagicLink={onMagicLink}
                  email={email}
                  setEmail={setEmail}
                  t={t}
                  hideGoogle={isPizza}
                />
              </section>

              <section className="rounded-2xl border border-brand-accent/30 bg-brand-accent/5 p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground text-background text-xs font-bold">2</span>
                    <QrCode className="h-5 w-5 shrink-0 text-brand-accent" />
                    <h2 className="text-base font-semibold text-foreground">{t.checkinSectionTitle}</h2>
                  </div>
                  <LanguageSelect lang={lang} setLang={setLang} />
                </div>
                <p className="text-xs text-muted-foreground mb-3">{t.checkinSectionSubtitle}</p>
                <QrScanButton
                  label={t.scanButton}
                  dialogTitle={t.scanDialogTitle}
                  aimHint={t.scanAimHint}
                  cameraError={t.scanCameraError}
                  noDetectorError={t.scanNoDetector}
                  cameraInfo={t.scanCameraInfo}
                  lang={lang}
                />
              </section>
            </div>
          )}
          {isConstruction && !sent && <PasswordLogin lang={lang} defaultEmail={email} onSignedIn={syncSessionAndOpenProjects} />}
        </div>

      </main>

      {isLoggen ? <LoggenFooter /> : isPizza ? <PizzaFooter /> : <MarketingFooter />}
    </div>
  );
}

function LanguageSelect({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  return (
    <Select value={lang} onValueChange={(value) => setLang(value as Lang)}>
      <SelectTrigger className="h-8 w-auto max-w-[7.5rem] shrink-0 gap-1 border-0 bg-transparent text-sm focus:ring-0 -mr-1" aria-label="Språk">
        <Languages className="h-4 w-4" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {LANGUAGES.map((language) => (
          <SelectItem key={language.code} value={language.code}>
            <span className="mr-2">{language.flag}</span>{language.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function LoginControls({
  loading,
  onGoogle,
  onApple,
  appleLabel,
  onMagicLink,
  email,
  setEmail,
  t,
  hideGoogle = false,
  primaryGoogle = false,
}: {
  loading: boolean;
  onGoogle: () => void;
  onApple?: (() => void) | undefined;
  appleLabel?: string;
  onMagicLink: (e: React.FormEvent) => void;
  email: string;
  setEmail: (v: string) => void;
  t: import("@/lib/login-i18n").LoginDict;
  hideGoogle?: boolean;
  primaryGoogle?: boolean;
}) {
  return (
    <div className="space-y-4">
      {!hideGoogle && (
        <>
          <Button
            variant={primaryGoogle ? "default" : "outline"}
            type="button"
            onClick={onGoogle}
            disabled={loading}
            className={primaryGoogle ? "w-full h-12 gap-3 rounded-lg font-semibold active:scale-[0.98] transition-all" : "w-full flex items-center justify-center gap-3 bg-background border border-border h-12 rounded-lg text-foreground font-semibold text-sm hover:bg-muted active:scale-[0.98] transition-all shadow-sm disabled:opacity-60"}
          >
            <GoogleIcon />
            {primaryGoogle ? documentLabel(t.google) : t.google}
          </Button>

          {onApple && (
            <Button
              type="button"
              onClick={onApple}
              disabled={loading}
              className="w-full h-12 gap-2 rounded-lg bg-apple-button text-apple-button-foreground hover:bg-apple-button/85 text-[20.64px] font-normal active:scale-[0.98] transition-all"
            >
              <img src={appleWhite.url} alt="" className="h-12 w-auto shrink-0 dark:hidden" />
              <img src={appleBlack.url} alt="" className="hidden h-12 w-auto shrink-0 dark:block" />
              {appleLabel}
            </Button>
          )}

          <div className="relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center"><span className="bg-card px-3 text-[11px] uppercase tracking-widest text-muted-foreground">{t.orEmail}</span></div>
          </div>
        </>
      )}


      <form onSubmit={onMagicLink} className="space-y-2">
        <Label htmlFor="email" className="text-xs text-muted-foreground">{t.email}</Label>
        <Input
          id="email"
          type="text"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t.emailPlaceholder}
          className="h-11 bg-background"
        />
        <Button
          variant="outline"
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-background border border-border h-12 rounded-lg text-foreground font-semibold text-sm hover:bg-muted active:scale-[0.98] transition-all shadow-sm disabled:opacity-60"
        >
          {loading ? t.sending : primaryGoogle ? documentLabel(t.sendLink) : t.sendLink}
        </Button>
      </form>
    </div>
  );
}

function documentLabel(label: string) {
  if (label === "Registrera / Logga in med Google") return "Fortsätt med Google";
  if (label === "Registrera / Skicka inloggningslänk") return "Skicka inloggningslänk";
  if (label === "Register / Sign-in with Google") return "Continue with Google";
  if (label === "Register / Send sign-in link") return "Send sign-in link";
  return label;
}

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.08-1.92 3.28-4.74 3.28-8.07z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.75c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0 0 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.12A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.12V7.04H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.96l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.46 2.13 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
    </svg>
  );
}
