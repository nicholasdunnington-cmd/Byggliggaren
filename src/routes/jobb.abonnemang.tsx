import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EkShell } from "@/components/entreprenadkoll/EkShell";
import { useEkAccount } from "@/components/entreprenadkoll/EkAccount";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { ACCOUNT_DELETE_WORD, accountDeleteConfirmed } from "@/lib/account-deletion";
import { deleteMyAccount, getMyAccountStatus } from "@/lib/account.functions";
import { ekAccess, ekCheckoutTrialEnd } from "@/lib/ek-billing";
import { createEkCheckout, createEkPortal, syncEkSubscription } from "@/lib/ek-billing.functions";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { useAppMode } from "@/lib/app-mode";
import { cancelEkReminders, ekRemindersAvailable, ekRemindersOff, setEkRemindersOff, syncEkReminders } from "@/lib/ek-reminders";
import { ekJobsQuery } from "@/components/entreprenadkoll/ek-jobs-query";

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
        {access.state === "demo" && <><h2 className="text-lg font-semibold">Testkonto – permanent aktivt</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Alla funktioner är tillgängliga utan betalning eller slutdatum.</p></>}
        {access.state === "trial" && <><h2 className="text-lg font-semibold">Provperiod – {access.daysLeft} {access.daysLeft === 1 ? "dag" : "dagar"} kvar</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Du provar gratis till och med {day(access.until)}. Allt du lägger in finns kvar när du börjar abonnera.</p></>}
        {access.state === "ended" && <><h2 className="text-lg font-semibold">Provperioden är slut</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Dina jobb finns kvar att läsa och kunden kan fortfarande ge klartecken. Nya jobb, tillägg och utskick kräver abonnemang.</p></>}
        {access.state === "subscribed" && <><h2 className="text-lg font-semibold">{access.cancels ? "Abonnemanget är uppsagt" : "Abonnemanget är aktivt"}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{access.pastDue ? "Senaste betalningen gick inte igenom. Uppdatera kortet så fortsätter allt som vanligt." : access.cancels ? `Du kan använda Entreprenadkoll till och med ${day(access.until)}.` : account.subscription_status === "trialing" ? `Provperioden pågår. Första betalningen dras ${day(access.until)}.` : `Nästa betalning dras ${day(access.until)}.`}</p></>}
      </section>

      {access.state === "demo" ? null : app.native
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
    <EkReminderChoice />
    <nav aria-label="Villkor och integritet" className="ek-rows mt-6">
      <Link to="/gdpr" search={{ site: "entreprenadkoll" }} className="ek-row"><span>Integritetspolicy</span><ChevronRight size={18} aria-hidden="true" /></Link>
      <Link to="/terms" search={{ site: "entreprenadkoll" }} className="ek-row"><span>Användarvillkor</span><ChevronRight size={18} aria-hidden="true" /></Link>
    </nav>
    <EkDeleteAccountSection />
  </EkShell>;
}

function EkDeleteAccountSection() {
  const { native } = useAppMode();
  const Disclosure = native ? "details" : "div";
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fetchStatus = useServerFn(getMyAccountStatus);
  const remove = useServerFn(deleteMyAccount);
  const [email, setEmail] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const { data, isLoading, isError } = useQuery({ queryKey: ["account-status"], queryFn: () => fetchStatus() });

  useEffect(() => {
    void supabase.auth.getUser().then(({ data: u }) => setEmail(u.user?.email ?? null));
  }, []);

  const mutation = useMutation({
    mutationFn: () => remove({ data: { confirm: typed, scope: "entreprenadkoll" } }),
    onSuccess: async () => {
      await cancelEkReminders();
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      qc.clear();
      toast.success("Kontot är raderat.");
      void navigate({ to: "/logga-in", replace: true });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return <section id="radera-konto" className="ek-card mt-8 scroll-mt-24" aria-labelledby="ek-delete-title">
    <Disclosure>
    {native ? <summary className="ek-account-disclosure"><h2 id="ek-delete-title" className="inline text-sm font-semibold">Ta bort konto</h2></summary> : <h2 id="ek-delete-title" className="text-lg font-semibold">Ta bort konto</h2>}
    {email && <p className="mt-1 break-all text-xs text-muted-foreground">Inloggad som {email}</p>}
    {isLoading ? (
      <p className="mt-3 text-sm text-muted-foreground">Kontrollerar kontot…</p>
    ) : isError || !data ? (
      <p role="alert" className="mt-3 text-sm text-destructive">Kontot kunde inte kontrolleras. Ladda om sidan och försök igen.</p>
    ) : (
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
        <p>
          Din inloggning, dina företagsuppgifter och alla dina jobb i Entreprenadkoll ({data.ekJobCount === 1 ? "1 jobb" : `${data.ekJobCount} jobb`}), inklusive avtal, tillägg, kvittofoton och ROT-uppgifter, tas bort permanent. Åtgärden går inte att ångra.
        </p>
        {data.hasActiveEkSubscription && (
          <p>Ditt aktiva abonnemang avslutas direkt i samband med raderingen så att inga fler betalningar dras.</p>
        )}
        <button type="button" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-destructive/40 px-4 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10" onClick={() => setOpen(true)}>
          Ta bort mitt konto
        </button>
      </div>
    )}

    </Disclosure>
    <Dialog open={open} onOpenChange={(next) => { if (!mutation.isPending) { setOpen(next); if (!next) setTyped(""); } }}>
      <DialogContent className="ha-theme max-w-md">
        <DialogHeader>
          <DialogTitle>Ta bort kontot permanent?</DialogTitle>
          <DialogDescription>
            Kontot {email ? <span className="font-medium text-foreground break-all">{email}</span> : null} och alla dina jobb i Entreprenadkoll raderas och du loggas ut. Åtgärden går inte att ångra.
          </DialogDescription>
        </DialogHeader>
        <label className="ek-field">
          Skriv {ACCOUNT_DELETE_WORD} för att bekräfta
          <input id="ek-account-delete-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={ACCOUNT_DELETE_WORD} autoComplete="off" autoCapitalize="characters" />
        </label>
        <DialogFooter className="gap-2 sm:gap-2">
          <button type="button" className="ha-secondary" onClick={() => { setOpen(false); setTyped(""); }} disabled={mutation.isPending}>Avbryt</button>
          <button type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground disabled:opacity-50" onClick={() => mutation.mutate()} disabled={!accountDeleteConfirmed(typed) || mutation.isPending}>
            {mutation.isPending && <Loader2 size={16} className="animate-spin" />}
            Radera kontot
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </section>;
}

/** Only in the app, where the phone itself shows the reminders; the choice is kept on this phone. */
function EkReminderChoice() {
  const [state, setState] = useState<"hidden" | "on" | "off">("hidden");
  const { data: jobs } = useQuery(ekJobsQuery);
  useEffect(() => { if (ekRemindersAvailable()) setState(ekRemindersOff() ? "off" : "on"); }, []);
  if (state === "hidden") return null;
  async function change(on: boolean) {
    setEkRemindersOff(!on);
    setState(on ? "on" : "off");
    if (!on) { await cancelEkReminders(); return; }
    if ((await syncEkReminders(jobs ?? [])) === "denied") toast.error("Telefonen tillåter inte notiser från appen. Slå på dem i telefonens inställningar.");
  }
  return <section className="ek-card mt-6" aria-label="Påminnelser">
    <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-5" checked={state === "on"} onChange={event => { void change(event.target.checked); }} /> Påminnelser i telefonen</label>
    <p className="mt-1 text-sm text-muted-foreground">När ett klart jobb har legat ofakturerat i tre dagar och när en fakturas betalningstid har gått ut.</p>
  </section>;
}
