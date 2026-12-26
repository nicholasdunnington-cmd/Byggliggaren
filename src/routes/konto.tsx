import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { deleteMyAccount, getMyAccountStatus } from "@/lib/account.functions";
import { ACCOUNT_DELETE_WORD, PASSWORD_MIN_LENGTH, accountDeleteConfirmed } from "@/lib/account-deletion";
import { getSiteBrand } from "@/lib/site-brand";
import { useAppMode } from "@/lib/app-mode";
import { ContactSection } from "@/components/ContactDetails";
import { isHiddenAppleEmail } from "@/lib/account-contact";

export const Route = createFileRoute("/konto")({
  // Sessionen finns bara i webbläsaren.
  ssr: false,
  head: () => {
    const name = getSiteBrand() === "personalloggen" ? "restaurangboken.se" : getSiteBrand() === "pizza" ? "Pizzaregistret" : "Byggliggaren";
    return {
      meta: [
        { title: `Mitt konto – ${name}` },
        { name: "description", content: "Se vilket konto du är inloggad med och radera kontot om du inte längre vill ha det." },
        { name: "robots", content: "noindex" },
        { property: "og:title", content: `Mitt konto – ${name}` },
        { property: "og:description", content: "Kontouppgifter och radering av konto." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: AccountPage,
});

function AccountPage() {
  const navigate = useNavigate();
  const nativeApp = useAppMode().native;
  const [construction] = useState(() => getSiteBrand() === "byggliggaren");
  const one = construction ? "projekt" : "verksamhet";
  const many = construction ? "projekt" : "verksamheter";
  const [pizza] = useState(() => getSiteBrand() === "pizza");
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const fetchStatus = useServerFn(getMyAccountStatus);
  const remove = useServerFn(deleteMyAccount);
  const { data, isLoading, isError } = useQuery({ queryKey: ["account-status"], queryFn: () => fetchStatus() });

  useEffect(() => {
    void supabase.auth.getUser().then(({ data: u }) => { setEmail(u.user?.email ?? null); setUserId(u.user?.id ?? null); });
  }, []);

  const mutation = useMutation({
    mutationFn: () => remove({ data: { confirm: typed } }),
    onSuccess: async () => {
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      toast.success("Kontot är raderat");
      void navigate({ to: "/", replace: true });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AppShell>
      <div className="max-w-xl">
        <h1 className="mb-1 flex items-center gap-2 text-2xl font-semibold">
          <UserRound className="h-6 w-6 text-muted-foreground" />
          Mitt konto
        </h1>
        <p className="mb-8 text-sm text-muted-foreground break-all">{email ? (!pizza && isHiddenAppleEmail(email) ? "Inloggad med Apple (dold e-postadress)" : `Inloggad som ${email}`) : "\u00a0"}</p>

        {!pizza && userId && <ContactSection userId={userId} loginEmail={email} />}

        {nativeApp && (
          <section className="mb-8 border-t border-border pt-6">
            <h2 className="text-lg font-semibold">Logga ut</h2>
            <p className="mt-1 text-sm text-muted-foreground">Du loggas ut från appen på den här telefonen. Projekten och personalliggaren finns kvar.</p>
            <Button variant="outline" className="mt-3 h-11 w-full" onClick={async () => { await supabase.auth.signOut(); void navigate({ to: "/login", replace: true }); }}>Logga ut</Button>
          </section>
        )}

        {construction && <PasswordSection />}

        <section className="border-t border-border pt-6">
          <h2 className="text-lg font-semibold">Radera konto</h2>
          {isLoading ? (
            <p className="mt-3 text-sm text-muted-foreground">Laddar…</p>
          ) : isError || !data ? (
            <p role="alert" className="mt-3 text-sm text-destructive">Kontot kunde inte kontrolleras. Ladda om sidan och försök igen.</p>
          ) : data.block === "owns_projects" ? (
            <div className="mt-3 space-y-3 text-sm text-muted-foreground">
              <p>
                Kontot äger {data.ownedProjects.length === 1 ? `ett ${one}` : `${data.ownedProjects.length} ${many}`}. Personalliggaren med
                alla in- och utcheckningar hör till {construction ? "projektet" : "verksamheten"} och ska enligt Skatteverkets regler sparas. Därför raderas den
                aldrig tillsammans med ett konto, och kontot kan inte tas bort så länge det äger {many}.
              </p>
              <ul className="divide-y divide-border rounded-md border border-border">
                {data.ownedProjects.map((p) => (
                  <li key={p.id}>
                    <Link to="/projects/$id" params={{ id: p.id }} className="block px-3 py-2.5 font-medium text-foreground hover:bg-muted">{p.name}</Link>
                  </li>
                ))}
              </ul>
              <p>
                Vill du lämna tjänsten? Säg upp abonnemanget under Inställningar → Abonnemang. Uppgifterna finns då kvar och kan visas vid en kontroll.
                Vill du att kontot ska tas bort helt, skriv till <a className="text-primary underline underline-offset-2" href="mailto:info@byggliggaren.com?subject=Radera%20konto">info@byggliggaren.com</a> så
                hjälper vi dig när sparkravet är uppfyllt.
              </p>
            </div>
          ) : data.block === "admin" ? (
            <p className="mt-3 text-sm text-muted-foreground">Det här är ett administratörskonto för tjänsten och kan inte raderas här.</p>
          ) : (
            <div className="mt-3 space-y-4 text-sm text-muted-foreground">
              <p>
                Din inloggning, ditt namn och din e-postadress tas bort{data.sharedProjects > 0 ? `, och du förlorar åtkomsten till ${data.sharedProjects === 1 ? `det ${one}` : `de ${data.sharedProjects} ${many}`} du är inbjuden till` : ""}. Det går inte att ångra.
              </p>
              <p>
                In- och utcheckningar och andra uppgifter som en arbetsgivare eller byggherre för i sin personalliggare påverkas inte. De hör till deras {one} och sparas enligt lag.
              </p>
              <Button variant="destructive" onClick={() => setOpen(true)}>Radera mitt konto</Button>
            </div>
          )}
        </section>
      </div>

      <Dialog open={open} onOpenChange={(o) => { if (!mutation.isPending) { setOpen(o); if (!o) setTyped(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Radera kontot permanent?</DialogTitle>
            <DialogDescription>Kontot {email ? <span className="font-medium text-foreground break-all">{email}</span> : null} tas bort och du loggas ut. Åtgärden går inte att ångra.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="account-delete-confirm">Skriv {ACCOUNT_DELETE_WORD} för att bekräfta</Label>
            <Input id="account-delete-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={ACCOUNT_DELETE_WORD} autoComplete="off" autoCapitalize="characters" className="text-base" />
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => { setOpen(false); setTyped(""); }} disabled={mutation.isPending}>Avbryt</Button>
            <Button variant="destructive" onClick={() => mutation.mutate()} disabled={!accountDeleteConfirmed(typed) || mutation.isPending}>
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Radera kontot
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function PasswordSection() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const tooShort = password.length < PASSWORD_MIN_LENGTH;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (tooShort) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(/weak|pwned|compromised|known/i.test(error.message) ? "Lösenordet är för vanligt eller har läckt. Välj ett annat." : /reauth|recent/i.test(error.message) ? "Logga ut och in igen och försök sedan på nytt." : "Lösenordet kunde inte sparas. Försök igen.");
      return;
    }
    setPassword("");
    toast.success("Lösenordet är sparat");
  }

  return (
    <section className="mb-8 border-t border-border pt-6">
      <h2 className="text-lg font-semibold">Lösenord</h2>
      <p className="mt-2 text-sm text-muted-foreground">Valfritt. Du loggar in med mejllänk eller Google som vanligt, och kan dessutom välja ett lösenord för ”Logga in med lösenord”.</p>
      <form onSubmit={save} className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="account-password">Nytt lösenord (minst {PASSWORD_MIN_LENGTH} tecken)</Label>
          <Input id="account-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="text-base" />
        </div>
        <Button type="submit" variant="outline" disabled={tooShort || busy}>Spara lösenord</Button>
      </form>
    </section>
  );
}
