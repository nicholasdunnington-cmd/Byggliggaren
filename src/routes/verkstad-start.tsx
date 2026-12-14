import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowRight, Building2, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { MarketingCheck } from "@/components/MarketingCheck";
import { QuickStartSignup } from "@/components/QuickStartSignup";
import { getSiteBrand } from "@/lib/site-brand";
import { INVITE_TOKEN_RE, invitePrefill, savePrefill, WORKSHOP_STORAGE_KEY, type ScbInviteRow } from "@/lib/scb-invite";

export const Route = createFileRoute("/verkstad-start")({
  validateSearch: (search: Record<string, unknown>): { t?: string } =>
    typeof search.t === "string" && INVITE_TOKEN_RE.test(search.t) ? { t: search.t } : {},
  beforeLoad: () => {
    if (getSiteBrand() !== "byggliggaren") throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Er verkstads personalliggare är förberedd – Byggliggaren" },
      { name: "description", content: "Personalliggare för verkstaden med namn och adress redan ifyllda. Första månaden gratis, sedan 299 kr/mån exkl. moms." },
      { property: "og:title", content: "Er verkstads personalliggare är förberedd" },
      { property: "og:description", content: "Starta Byggliggaren för verkstaden med uppgifterna redan ifyllda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: WorkshopStart,
});

const POINTS = [
  "Mekaniker och inhyrda checkar in med mobilen via QR-kod vid porten",
  "Liggaren kan visas direkt när Skatteverket gör oanmäld kontroll",
  "Möter Skatteverkets krav för fordonsservice",
  "Första månaden gratis, sedan 299 kr/mån exkl. moms – ingen bindningstid",
];

function WorkshopStart() {
  const { t } = Route.useSearch();
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    setReady(true);
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  const { data: row, isLoading } = useQuery({
    queryKey: ["workshop-invite", t],
    enabled: ready && !!t,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("workshop_invite_open", { _token: t! });
      if (error) throw error;
      return ((data as ScbInviteRow[] | null) ?? [])[0] ?? null;
    },
  });
  const prefill = row && t ? invitePrefill(t, row) : null;
  useEffect(() => {
    if (prefill) savePrefill(prefill, WORKSHOP_STORAGE_KEY);
  }, [prefill?.token, prefill?.name]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <MarketingHeader />
      <main className="flex-1 mx-auto w-full max-w-md px-4 py-8">
        {!ready || (t && isLoading) ? (
          <p className="text-center text-sm text-muted-foreground">Hämtar er verkstad…</p>
        ) : (
          <>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight leading-tight">
              {prefill ? `Välkommen, ${prefill.name}${prefill.city ? ` i ${prefill.city}` : ""}!` : "Personalliggare för verkstaden"}
            </h1>
            <p className="mt-3 text-muted-foreground">
              {prefill
                ? "Vi har förberett verkstadens personalliggare. Logga in med e-post eller Google, så är namn och adress redan ifyllda när ni skapar arbetsstället."
                : "Kom igång på under en minut – lägg upp verkstaden och skriv ut QR-koden."}
            </p>
            {prefill && (
              <div className="mt-5 rounded-xl border border-border bg-card p-4 text-sm space-y-2">
                <p className="flex items-start gap-2"><Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span><span className="font-semibold">{prefill.name}</span>
                    {prefill.company && prefill.company !== prefill.name && <span className="block text-muted-foreground">{prefill.company}</span>}
                  </span>
                </p>
                {(prefill.address || prefill.city) && (
                  <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                    <span>{[prefill.address, prefill.city].filter(Boolean).join(", ")}</span>
                  </p>
                )}
              </div>
            )}
            <ul className="mt-5 space-y-2 text-sm">
              {POINTS.map((p) => <li key={p} className="flex items-start gap-2"><MarketingCheck />{p}</li>)}
            </ul>
            {signedIn ? (
              <Button asChild size="lg" className="cta-start mt-6 w-full"><Link to="/projekt">Skapa arbetsstället <ArrowRight /></Link></Button>
            ) : (
              <div className="mt-6"><QuickStartSignup brand="byggliggaren" defaultEmail={row?.email ?? ""} /></div>
            )}
            <p className="mt-6 text-sm">
              <Link to="/personalliggare-for/fordonsservice" className="text-primary underline underline-offset-4">Läs mer om personalliggare för fordonsservice</Link>
            </p>
          </>
        )}
      </main>
      <MarketingFooter />
    </div>
  );
}
