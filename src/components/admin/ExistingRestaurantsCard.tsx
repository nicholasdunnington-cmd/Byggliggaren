import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CalendarClock, Loader2, Square, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getScbExistingStatus, setScbExistingFetch } from "@/lib/scb-restaurants.functions";
import { scbExistingEmail } from "@/lib/scb-restaurants";

type Status = Awaited<ReturnType<typeof getScbExistingStatus>>;
const n = (v: number) => v.toLocaleString("sv-SE");
/** Exempel för förhandsvisningen; inget verkligt ställe. */
const EXAMPLE = { name: "Exempelkrogen", company_name: null, city: "Göteborg", invite_token: null };

/** Alla restauranger som redan fanns i SCB:s register: hämtning av kontaktuppgifter i bakgrunden och väg vidare till schemalagda utskick. */
export function ExistingRestaurantsCard() {
  const load = useServerFn(getScbExistingStatus);
  const toggle = useServerFn(setScbExistingFetch);
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(() => load().then(setStatus).catch((e: any) => toast.error(e?.message ?? "Kunde inte läsa listan")), [load]);
  useEffect(() => { void reload(); }, [reload]);
  const running = status?.running === true;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => void reload(), 60000);
    return () => clearInterval(t);
  }, [running, reload]);

  async function onToggle(on: boolean) {
    setBusy(true);
    try {
      const result = await toggle({ data: { on } });
      setStatus((previous) => previous ? { ...previous, running: result.running } : previous);
      toast.success(on ? "Hämtningen är igång och fortsätter i bakgrunden tills alla ställen är klara." : "Hämtningen är stoppad. Hämtade adresser finns kvar och kan användas för utskick.");
      await reload();
    } catch (e: any) { toast.error(e?.message ?? "Kunde inte ändra hämtningen"); }
    finally { setBusy(false); }
  }

  const mail = scbExistingEmail(EXAMPLE);
  return (
    <Card data-testid="existing-restaurants">
      <CardHeader>
        <CardTitle>Befintliga restauranger i Sverige (SCB)</CardTitle>
        <CardDescription>
          Alla ställen som redan fanns i SCB:s register när bevakningen startade. De får ett eget mejl utan gratulation till nystart, med filmen,
          30 dagar gratis och en personlig länk där namn och adress redan är ifyllda. Ställen med reklamspärr och enskilda firmor får inget mejl.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {!status ? <p className="text-muted-foreground">Laddar…</p> : (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Ställen totalt", status.total],
              ["Kvar att hämta", status.todo],
              ["Med e-post", status.withEmail],
              ["Klara att mejla", status.ready],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md border border-border p-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-lg font-semibold tabular-nums">{n(Number(value))}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {!running && (
            <Button disabled={busy || !status || status.todo === 0} onClick={() => void onToggle(true)}>
              {busy ? <Loader2 className="animate-spin" /> : <Search />} Hämta kontaktuppgifter från SCB
            </Button>
          )}
          <Button variant="outline" disabled={busy || !running} onClick={() => void onToggle(false)}>
            {busy && running ? <Loader2 className="animate-spin" /> : <Square />} Stoppa hämtningen
          </Button>
          <Button asChild variant="outline">
            <Link to="/admin/utskick" search={{ tab: "forsta" }}><CalendarClock /> Planera utskick</Link>
          </Button>
          <span className="text-muted-foreground">
            {running ? "Hämtar i bakgrunden, ungefär 2 400 ställen i timmen. Du kan stänga sidan."
              : status && status.todo === 0 ? "Alla kontaktuppgifter är hämtade."
              : status ? `${n(status.contacted)} har fått första mejlet.` : ""}
          </span>
        </div>
        <p className="text-muted-foreground">
          Du kan planera utskick med de adresser som redan hämtats, även medan hämtningen pågår.
          När du stoppar startas inga fler omgångar. En redan startad omgång kan bli klar; hämtade uppgifter finns kvar.
        </p>
        <details className="rounded-md border border-border p-3">
          <summary className="cursor-pointer font-medium">Visa mejlet som skickas</summary>
          <p className="mt-3 font-medium">{mail.subject}</p>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-sm text-muted-foreground [overflow-wrap:anywhere]">{mail.body}</pre>
        </details>
      </CardContent>
    </Card>
  );
}
