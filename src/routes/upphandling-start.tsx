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
import { INVITE_TOKEN_RE, TENDER_STORAGE_KEY, tenderPrefill, savePrefill, type TenderInviteRow } from "@/lib/scb-invite";

export const Route = createFileRoute("/upphandling-start")({
  validateSearch: (search: Record<string, unknown>): { t?: string } =>
    typeof search.t === "string" && INVITE_TOKEN_RE.test(search.t) ? { t: search.t } : {},
  beforeLoad: () => {
    if (getSiteBrand() !== "byggliggaren") throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Ert tilldelade kontrakt är förberett – Byggliggaren" },
      { name: "description", content: "Personalliggare för ert tilldelade byggkontrakt med projekt, beställare och huvudentreprenör redan ifyllda. 299 kr/mån exkl. moms per projekt." },
      { property: "og:title", content: "Ert tilldelade byggkontrakt är förberett i Byggliggaren" },
      { property: "og:description", content: "Lägg upp personalliggaren för kontraktet med uppgifterna från upphandlingen redan ifyllda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: TenderStart,
});

const CHECKLIST = [
  "Se till att byggarbetsplatsen är anmäld till Skatteverket innan arbetet startar",
  "Ha en elektronisk personalliggare på plats från första arbetsdagen",
  "Bjud in underentreprenörerna – de checkar in i samma liggare",
  "Alla på bygget checkar in med mobilen via QR-kod – liggaren möter Skatteverkets krav",
  "299 kr/mån exkl. moms per projekt, ingen bindningstid – avgiften räknas från byggstarten",
];

function TenderStart() {
  const { t } = Route.useSearch();
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    setReady(true);
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  const { data: row, isLoading } = useQuery({
    queryKey: ["tender-invite", t],
    enabled: ready && !!t,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("tender_invite_open", { _token: t! });
      if (error) throw error;
      return ((data as TenderInviteRow[] | null) ?? [])[0] ?? null;
    },
  });
  const prefill = row && t ? tenderPrefill(t, row) : null;
  useEffect(() => {
    if (prefill) savePrefill(prefill, TENDER_STORAGE_KEY);
  }, [prefill?.token, prefill?.name]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <MarketingHeader />
      <main className="flex-1 mx-auto w-full max-w-md px-4 py-8">
        {!ready || (t && isLoading) ? (
          <p className="text-center text-sm text-muted-foreground">Hämtar ert projekt…</p>
        ) : (
          <>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight leading-tight">
              {prefill ? `${prefill.name} är förberett` : "Personalliggare för ert byggkontrakt"}
            </h1>
            <p className="mt-3 text-muted-foreground">
              {prefill
                ? "Logga in med e-post eller Google, så är projektet, beställaren och ert företag redan ifyllda när ni skapar projektet."
                : "Lägg upp projektet på några minuter och skriv ut QR-skylten till bygget."}
            </p>
            {prefill && (
              <div className="mt-5 rounded-xl border border-border bg-card p-4 text-sm space-y-2">
                <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span><span className="font-semibold">{prefill.name}</span>{prefill.city && <span className="block text-muted-foreground">{prefill.city}</span>}</span>
                </p>
                {prefill.byggherre && (
                  <p className="flex items-start gap-2"><Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                    <span>Beställare: {prefill.byggherre}</span>
                  </p>
                )}
                <p className="flex items-start gap-2"><Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>Huvudentreprenör: {prefill.company}{prefill.orgNr && <span className="block text-muted-foreground">Org.nr {prefill.orgNr}</span>}</span>
                </p>
              </div>
            )}
            <h2 className="mt-6 text-base font-semibold">Checklista inför byggstart</h2>
            <ul className="mt-2 space-y-2 text-sm">
              {CHECKLIST.map((p) => <li key={p} className="flex items-start gap-2"><MarketingCheck />{p}</li>)}
            </ul>
            {signedIn ? (
              <Button asChild size="lg" className="cta-start mt-6 w-full"><Link to="/projekt">Skapa projektet <ArrowRight /></Link></Button>
            ) : (
              <div className="mt-6"><QuickStartSignup brand="byggliggaren" defaultEmail={row?.email ?? ""} /></div>
            )}
            <p className="mt-6 text-sm">
              <Link to="/krav" className="text-primary underline underline-offset-4">Läs mer om kraven på personalliggare i bygg</Link>
            </p>
          </>
        )}
      </main>
      <MarketingFooter />
    </div>
  );
}
