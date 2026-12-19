import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EkShell } from "@/components/entreprenadkoll/EkShell";
import { useEkAccount } from "@/components/entreprenadkoll/EkAccount";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { ekAccess, ekCheckoutTrialEnd } from "@/lib/ek-billing";
import { createEkCheckout, createEkPortal, syncEkSubscription } from "@/lib/ek-billing.functions";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { useAppMode } from "@/lib/app-mode";

export const Route = createFileRoute("/jobb/abonnemang")({
  ssr: false,
  head: () => ekHead("Abonnemang", "Provperiod och abonnemang för Entreprenadkoll."),
  beforeLoad: async () => {
    requireEntreprenadkollPage();
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/logga-in" });
  },
  component: SubscriptionPage,
});

const day = (iso: string | null) => iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "long", year: "numeric" }) : "";

function SubscriptionPage() {
  const qc = useQueryClient();
  const app = useAppMode();
  const { data: account, isLoading, isError, refetch } = useEkAccount();
  const checkout = useServerFn(createEkCheckout);
  const portal = useServerFn(createEkPortal);
  const sync = useServerFn(syncEkSubscription);
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const returnUrl = `${window.location.origin}/jobb/abonnemang`;

  // Tillbaka från betalningen: läs abonnemanget direkt så att sidan inte väntar på betalningsbekräftelsen.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("klar") !== "1") return;
    window.history.replaceState(null, "", window.location.pathname);
    void (async () => {
      try {
        const result = await sync({ data: { environment: getStripeEnvironment() } });
        await qc.invalidateQueries({ queryKey: ["ek-account"] });
        if (result.synced) toast.success("Abonnemanget är igång.");
      } catch { /* statusen uppdateras när betalningsbekräftelsen kommer */ }
    })();
  }, [qc, sync]);

  async function fetchClientSecret() {
    const result = await checkout({ data: { returnUrl: `${returnUrl}?klar=1`, environment: getStripeEnvironment() } });
    if ("error" in result) { toast.error(result.error); setPaying(false); throw new Error(result.error); }
    return result.clientSecret;
  }

  async function openPortal() {
    setBusy(true);
    try {
      const result = await portal({ data: { returnUrl, environment: getStripeEnvironment() } });
      if ("error" in result) toast.error(result.error); else window.location.href = result.url;
    } catch { toast.error("Sidan för abonnemanget kunde inte öppnas. Försök igen om en stund."); }
    setBusy(false);
  }

  const access = account ? ekAccess(account, Date.now()) : null;
  const firstCharge = account && ekCheckoutTrialEnd(Math.floor(Date.now() / 1000), account.trial_ends_at) ? day(account.trial_ends_at) : null;

  return <EkShell back hideAccountNotice>
    <h1 className="text-2xl font-semibold tracking-tight">Abonnemang</h1>
    {isLoading && <p className="mt-6 text-sm text-muted-foreground">Hämtar ditt konto…</p>}
    {isError && <div className="ek-card mt-6"><p className="text-sm">Kontot kunde inte hämtas.</p><button className="ek-link" onClick={() => { void refetch(); }}>Försök igen</button></div>}
    {access && account && <>
      <section className="ek-card mt-5" aria-label="Status">
        {access.state === "trial" && <><h2 className="text-lg font-semibold">Provperiod – {access.daysLeft} {access.daysLeft === 1 ? "dag" : "dagar"} kvar</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Du provar gratis till och med {day(access.until)}. Allt du lägger in finns kvar när du börjar abonnera.</p></>}
        {access.state === "ended" && <><h2 className="text-lg font-semibold">Provperioden är slut</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Dina jobb finns kvar att läsa och kunden kan fortfarande ge klartecken. Nya jobb, tillägg och utskick kräver abonnemang.</p></>}
        {access.state === "subscribed" && <><h2 className="text-lg font-semibold">{access.cancels ? "Abonnemanget är uppsagt" : "Abonnemanget är aktivt"}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{access.pastDue ? "Senaste betalningen gick inte igenom. Uppdatera kortet så fortsätter allt som vanligt." : access.cancels ? `Du kan använda Entreprenadkoll till och med ${day(access.until)}.` : account.subscription_status === "trialing" ? `Provperioden pågår. Första betalningen dras ${day(access.until)}.` : `Nästa betalning dras ${day(access.until)}.`}</p></>}
      </section>

      {app.native
        ? <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Abonnemanget hanteras på webbplatsen entreprenadkoll.se. Ingen betalning görs i appen.</p>
        : access.state === "subscribed"
          ? <div className="mt-4"><button className="ha-secondary w-full" disabled={busy} onClick={() => { void openPortal(); }}>Hantera abonnemang</button><p className="mt-2 text-xs leading-relaxed text-muted-foreground">Byt kort, hämta kvitton eller säg upp. Uppsägning gäller från periodens slut.</p></div>
          : paying
            ? <div className="mt-4 overflow-hidden rounded-xl bg-white" id="checkout"><EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}><EmbeddedCheckout /></EmbeddedCheckoutProvider></div>
            : <section className="ek-card mt-4" aria-label="Pris">
                <p className="text-3xl font-semibold tracking-tight">329 kr<span className="text-base font-medium text-muted-foreground"> / månad per person</span></p>
                <p className="mt-1 text-sm text-muted-foreground">Exklusive moms (411,25 kr inklusive moms). Ingen bindningstid.</p>
                <p className="mt-3 text-sm leading-relaxed">{firstCharge ? `Resten av provperioden ingår – första betalningen dras ${firstCharge}.` : "Första betalningen dras direkt och sedan varje månad."}</p>
                <button className="ha-primary mt-4 w-full" onClick={() => setPaying(true)}>Starta abonnemang</button>
              </section>}
    </>}
  </EkShell>;
}
