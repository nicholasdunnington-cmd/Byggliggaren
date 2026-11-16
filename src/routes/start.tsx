import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowRight, MapPin, Building2, BookOpen } from "lucide-react";
import { RESTAURANT_MANUAL_PATH } from "@/lib/restaurant-manual";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { MarketingCheck } from "@/components/MarketingCheck";
import { QuickStartSignup } from "@/components/QuickStartSignup";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLanding";
import heroAsset from "@/assets/personalloggen-hero.jpg.asset.json";
import { SwedishCityTicker } from "@/components/SwedishCityTicker";
import { StartBenefits } from "@/components/personalloggen/StartBenefits";
import { requireRestaurantPage } from "@/lib/restaurant-page-access";
import { INVITE_TOKEN_RE, invitePrefill, savePrefill, type ScbInviteRow } from "@/lib/scb-invite";

export const Route = createFileRoute("/start")({
  validateSearch: (search: Record<string, unknown>): { t?: string } =>
    typeof search.t === "string" && INVITE_TOKEN_RE.test(search.t) ? { t: search.t } : {},
  beforeLoad: () => requireRestaurantPage(),
  head: () => ({
    meta: [
      { title: "Kom igång med er personalliggare – Restaurangboken" },
      { name: "description", content: "Er personalliggare är förberedd med verksamhetens namn och adress. Prova Restaurangboken gratis i en månad." },
      { property: "og:title", content: "Er personalliggare är förberedd – Restaurangboken" },
      { property: "og:description", content: "Starta er kostnadsfria provmånad med namn och adress redan ifyllda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StartPage,
});

function StartPage() {
  const { t } = Route.useSearch();
  const [signedIn, setSignedIn] = useState(false);
  // Läses först i webbläsaren så att länkförhandsvisningar i mejlprogram inte räknas som öppnad länk.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  const { data: row, isLoading } = useQuery({
    queryKey: ["scb-invite", t],
    enabled: ready && !!t,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("scb_invite_open", { _token: t! });
      if (error) throw error;
      return ((data as ScbInviteRow[] | null) ?? [])[0] ?? null;
    },
  });
  const prefill = row && t ? invitePrefill(t, row) : null;
  useEffect(() => {
    if (prefill) savePrefill(prefill);
  }, [prefill?.token, prefill?.name]); // eslint-disable-line react-hooks/exhaustive-deps

  const loading = !ready || (!!t && isLoading);

  return (
    <div className="theme-loggen min-h-screen flex flex-col bg-background text-foreground pb-10">
      <LoggenHeader />
      <main className="flex-1 mx-auto w-full max-w-md px-4 py-6 md:py-10">
        {loading ? (
          <p className="text-center text-sm text-muted-foreground">Hämtar er verksamhet…</p>
        ) : prefill ? (
          <>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight leading-tight">
              Välkommen, {prefill.name}{prefill.city ? ` i ${prefill.city}` : ""}!
            </h1>
            <p className="mt-3 text-muted-foreground">
              Vi har förberett er personalliggare. Logga in med e-post eller Google, så är namn och adress redan ifyllda när ni skapar verksamheten.
            </p>
            <HeroStrip />
            <div className="mt-5 rounded-xl border border-border bg-card p-4 text-sm space-y-2">
              <p className="flex items-start gap-2"><Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span><span className="font-semibold">{prefill.name}</span>
                  {prefill.company && prefill.company !== prefill.name && <span className="block text-muted-foreground">{prefill.company}{prefill.orgNr && ` · ${prefill.orgNr}`}</span>}
                  {(!prefill.company || prefill.company === prefill.name) && prefill.orgNr && <span className="block text-muted-foreground">Org.nr {prefill.orgNr}</span>}
                </span>
              </p>
              {(prefill.address || prefill.city) && (
                <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>{[prefill.address, prefill.city].filter(Boolean).join(", ")}</span>
                </p>
              )}
            </div>
            <div className="mt-4"><SwedishCityTicker prefix="Vi är aktiva på caféer och restauranger i" nearCity={prefill.city} /></div>
            <Offer />
            {signedIn ? (
              <Button asChild size="lg" className="mt-5 w-full" id="kom-igang"><Link to="/projekt">Skapa verksamheten <ArrowRight /></Link></Button>
            ) : (
              <div id="kom-igang" className="mt-4 scroll-mt-24"><QuickStartSignup brand="personalloggen" defaultEmail={row?.email ?? ""} onStart={() => void supabase.rpc("scb_invite_step", { _token: prefill.token, _step: "signup" })} /></div>
            )}
            <ManualLink />
            <StartBenefits />
          </>
        ) : (
          <>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight leading-tight">Kom igång med Restaurangboken</h1>
            <p className="mt-3 text-muted-foreground">
              {t ? "Vi hittade inte den förberedda verksamheten för länken. Ni kan ändå starta direkt – det tar under en minut att fylla i namn och adress." : "Starta er personalliggare direkt – det tar under en minut."}
            </p>
            <HeroStrip />
            <div className="mt-4"><SwedishCityTicker prefix="Vi är aktiva på caféer och restauranger i" /></div>
            <Offer />
            {signedIn ? (
              <Button asChild size="lg" className="mt-5 w-full" id="kom-igang"><Link to="/projekt">Till mina verksamheter <ArrowRight /></Link></Button>
            ) : (
              <div id="kom-igang" className="mt-4 scroll-mt-24"><QuickStartSignup brand="personalloggen" /></div>
            )}
            <ManualLink />
            <StartBenefits />
          </>
        )}
      </main>
      <LoggenFooter />
    </div>
  );
}

function HeroStrip() {
  return (
    <img
      src={heroAsset.url}
      alt="Caféägare planerar veckans schema på en surfplatta vid disken"
      width={1280}
      height={720}
      loading="lazy"
      className="mt-5 w-full aspect-[21/9] object-cover rounded-xl border border-border"
    />
  );
}

function ManualLink() {
  return (
    <a
      href={RESTAURANT_MANUAL_PATH}
      target="_blank"
      rel="noopener"
      className="mt-5 flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
        <BookOpen className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">Läs användarhandboken</span>
        <span className="block text-xs text-muted-foreground">Så kommer ni igång, steg för steg (PDF, 10 sidor)</span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </a>
  );
}

function Offer() {
  const items = [
    "Första månaden helt kostnadsfri – inga kortuppgifter krävs",
    "Därefter 849 kr/mån exkl. moms för upp till tre verksamhetsställen",
    "Ingen bindningstid – ren personalliggare eller med schema och OB-underlag",
  ];
  return (
    <ul className="mt-5 space-y-2 text-sm">
      {items.map((i) => (
        <li key={i} className="flex items-start gap-2.5"><MarketingCheck className="bg-primary text-primary-foreground" /><span>{i}</span></li>
      ))}
    </ul>
  );
}
