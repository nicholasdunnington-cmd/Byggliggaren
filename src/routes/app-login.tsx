import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { AppLoadingMark } from "@/components/AppLoadingMark";
import { createAppLoginCode } from "@/lib/app-login.functions";
import { APP_LOGIN_PATH, APP_LOGIN_PENDING_KEY, APP_LOGIN_TOKEN, appLoginReturnUrl, parseAppLoginPending, type AppLoginPending } from "@/lib/app-browser-login";
import logo from "@/assets/logo.webp";
import { getSiteBrand } from "@/lib/site-brand";
import { appFor } from "@/lib/app-identity";
import { RestaurantBrand } from "@/components/personalloggen/RestaurantBrand";
import { getIsEntreprenadkollSite } from "@/lib/entreprenadkoll-site";

/**
 * Öppnas av appen i telefonens egen webbläsare: loggar in med Google eller Apple och lämnar sedan över till appen.
 * Sajten avgör vilken app som får tillbaka inloggningen, så Restaurangbokens sida visar aldrig Byggliggaren.
 * Sidan gör ingenting för den som öppnar den utan att komma från appen.
 */
export const Route = createFileRoute("/app-login")({
  loader: () => ({ brand: getIsEntreprenadkollSite() ? "entreprenadkoll" : getSiteBrand() }),
  head: ({ loaderData }) => ({ meta: [
    { title: `Logga in i appen – ${appFor(loaderData?.brand).name}` },
    { name: "description", content: `Inloggning för appen ${appFor(loaderData?.brand).name}.` },
    { property: "og:title", content: `Logga in i appen – ${appFor(loaderData?.brand).name}` },
    { property: "og:description", content: `Inloggning för appen ${appFor(loaderData?.brand).name}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AppLoginPage,
});

type Step = { kind: "working" } | { kind: "done"; returnUrl: string } | { kind: "error"; retry: AppLoginPending | null };

async function waitForSession(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return true;
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => { subscription.unsubscribe(); resolve(false); }, 10_000);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) return;
      window.clearTimeout(timer);
      subscription.unsubscribe();
      resolve(true);
    });
  });
}

function AppLoginPage() {
  const { brand } = Route.useLoaderData();
  const app = appFor(brand);
  const restaurant = app.key === "personalloggen";
  const createCode = useServerFn(createAppLoginCode);
  const [step, setStep] = useState<Step>({ kind: "working" });
  const started = useRef(false);

  const finish = useCallback(async (pending: AppLoginPending) => {
    if (!(await waitForSession())) { setStep({ kind: "error", retry: pending }); return; }
    try {
      const { code } = await createCode({ data: { challenge: pending.challenge } });
      window.sessionStorage.removeItem(APP_LOGIN_PENDING_KEY);
      // Webbläsarfönstret ska inte ligga kvar inloggat; appen får sin egen inloggning.
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      const returnUrl = appLoginReturnUrl(code, brand);
      setStep({ kind: "done", returnUrl });
      window.location.href = returnUrl;
    } catch {
      setStep({ kind: "error", retry: pending });
    }
  }, [createCode, brand]);

  const start = useCallback(async (pending: AppLoginPending) => {
    setStep({ kind: "working" });
    window.sessionStorage.setItem(APP_LOGIN_PENDING_KEY, JSON.stringify({ ...pending, at: Date.now() }));
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    try {
      const result = await lovable.auth.signInWithOAuth(pending.provider, {
        redirect_uri: `${window.location.origin}${APP_LOGIN_PATH}`,
        ...(pending.provider === "google" ? { extraParams: { prompt: "select_account" } } : {}),
      });
      if (result.error) { setStep({ kind: "error", retry: pending }); return; }
      if (result.redirected) return;
      await finish(pending);
    } catch {
      setStep({ kind: "error", retry: pending });
    }
  }, [finish]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    const provider = params.get("provider");
    const challenge = params.get("c");
    if ((provider === "google" || provider === "apple") && challenge && APP_LOGIN_TOKEN.test(challenge)) {
      window.history.replaceState(null, "", APP_LOGIN_PATH);
      void start({ provider, challenge, at: Date.now() });
      return;
    }
    const pending = parseAppLoginPending(window.sessionStorage.getItem(APP_LOGIN_PENDING_KEY), Date.now());
    if (pending) void finish(pending);
    else setStep({ kind: "error", retry: null });
  }, [start, finish]);

  return (
    <main className={`${restaurant ? "theme-loggen " : ""}${app.key === "entreprenadkoll" && step.kind === "working" ? "ha-theme ek-auth-loading " : ""}flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center text-foreground`}>
      {step.kind !== "working" && (restaurant ? <span className="rounded-lg bg-loggen-banner px-4 py-3"><RestaurantBrand /></span> : app.key === "entreprenadkoll" ? <img src="/entreprenadkoll-logo.svg" alt="Entreprenadkoll.se" width={220} height={40} className="h-10 w-auto rounded-md" /> : <img src={logo} alt="Byggliggaren" className="h-10 w-auto rounded-md object-contain" />)}
      {step.kind === "working" && <AppLoadingMark brand={brand} label="Öppnar inloggningen…" />}
      {step.kind === "done" && (
        <div className="mt-8 w-full max-w-sm">
          <h1 className="text-xl font-semibold tracking-tight">Du är inloggad</h1>
          <p className="mt-2 text-sm text-muted-foreground">Appen öppnas nu. Händer inget, tryck på knappen.</p>
          <Button asChild className="mt-6 h-12 w-full rounded-lg text-base font-medium"><a href={step.returnUrl}>Öppna appen</a></Button>
        </div>
      )}
      {step.kind === "error" && (
        <div className="mt-8 w-full max-w-sm" role="alert">
          <h1 className="text-xl font-semibold tracking-tight">Inloggningen blev inte klar</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {step.retry ? "Försök igen, eller stäng fönstret och välj ett annat sätt att logga in i appen." : `Den här sidan öppnas från appen ${app.name}. Stäng fönstret och logga in i appen.`}
          </p>
          {step.retry && <Button className="mt-6 h-12 w-full rounded-lg text-base font-medium" onClick={() => { if (step.retry) void start(step.retry); }}>Försök igen</Button>}
        </div>
      )}
    </main>
  );
}
