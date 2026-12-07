import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, FileCode2, Loader2, Lock, MessageSquare, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createControlRequest, getControlLedger, getControlProject, getControlStatus, unlockControlWithPin } from "@/lib/control-access.functions";
import { CONTROL_UNLOCK_HOURS, controlSmsHref } from "@/lib/control-access";
import { computeLivePresence, formatDateTime, formatTime } from "@/lib/presence";
import { buildSkvXml, downloadXml, skvFilename } from "@/lib/skv-xml";
import { exportCsv, type InspectionRow } from "@/lib/export";
import logo from "@/assets/logo.webp";
import { useAppMode } from "@/lib/app-mode";
import { validControlPin } from "@/lib/control-pin";

export const Route = createFileRoute("/kontrollbesok/$token")({
  head: () => ({
    meta: [
      { title: "Kontrollbesök – personalliggare | Byggliggaren" },
      { name: "description", content: "Begär åtkomst till byggarbetsplatsens personalliggare vid Skatteverkets kontrollbesök." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Kontrollbesök – personalliggare | Byggliggaren" },
      { property: "og:description", content: "Begär åtkomst till byggarbetsplatsens personalliggare vid kontrollbesök." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ControlVisit,
});

type Saved = { requestId: string; viewerKey: string; phone: string | null; smsBody: string; notified: number };

function storageKey(token: string) { return `control-request:${token}`; }
function readSaved(token: string): Saved | null {
  try { const raw = window.localStorage.getItem(storageKey(token)); return raw ? (JSON.parse(raw) as Saved) : null; } catch { return null; }
}

function ControlVisit() {
  const nativeApp = useAppMode().native;
  const qc = useQueryClient();
  const unlockPin = useServerFn(unlockControlWithPin);
  const [pin, setPin] = useState("");
  const { token } = useParams({ from: "/kontrollbesok/$token" });
  const loadProject = useServerFn(getControlProject);
  const request = useServerFn(createControlRequest);
  const loadStatus = useServerFn(getControlStatus);
  const loadLedger = useServerFn(getControlLedger);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setSaved(readSaved(token)); }, [token]);

  const { data: project, isLoading } = useQuery({ queryKey: ["control-project", token], queryFn: () => loadProject({ data: { token } }) });
  const { data: status } = useQuery({
    queryKey: ["control-status", saved?.requestId],
    queryFn: () => { if (!saved) throw new Error("Ingen kontrollbegäran"); return loadStatus({ data: { requestId: saved.requestId, viewerKey: saved.viewerKey } }); },
    enabled: !!saved,
    refetchInterval: (q) => (q.state.data?.state === "pending" ? 4000 : q.state.data?.state === "approved" ? 60000 : false),
  });
  const state = status?.state;
  const { data: ledger, isFetching: ledgerLoading, refetch } = useQuery({
    queryKey: ["control-ledger", saved?.requestId],
    queryFn: () => { if (!saved) throw new Error("Ingen kontrollbegäran"); return loadLedger({ data: { requestId: saved.requestId, viewerKey: saved.viewerKey } }); },
    enabled: !!saved && state === "approved",
    refetchInterval: 60000,
  });

  async function onRequest() {
    setBusy(true);
    try {
      const res = await request({ data: { token, note } });
      if (!res.ok) { toast.error(res.error); return; }
      const next: Saved = { requestId: res.requestId, viewerKey: res.viewerKey, phone: res.phone, smsBody: res.smsBody, notified: res.notified };
      try { window.localStorage.setItem(storageKey(token), JSON.stringify(next)); } catch { /* visas ändå i den här fliken */ }
      setSaved(next);
    } catch { toast.error("Begäran kunde inte skickas. Kontrollera uppkopplingen och försök igen."); }
    finally { setBusy(false); }
  }
  function startOver() {
    try { window.localStorage.removeItem(storageKey(token)); } catch { /* ignore */ }
    setSaved(null);
  }

  async function onPin() {
    if (!saved || !validControlPin(pin)) return;
    setBusy(true);
    try {
      const result = await unlockPin({ data: { requestId: saved.requestId, viewerKey: saved.viewerKey, pin } });
      if (!result.ok) toast.error(result.error);
      else { setPin(""); await qc.invalidateQueries({ queryKey: ["control-status", saved.requestId] }); }
    } catch { toast.error("Koden kunde inte kontrolleras. Försök igen."); }
    finally { setBusy(false); }
  }

  const open = state === "approved" && ledger?.open === true ? ledger : null;
  const rows = (open?.checkIns ?? []) as InspectionRow[];
  const onSite = computeLivePresence(rows as never);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
  const todays = rows.filter((r) => new Date(r.ts).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }) === today);
  const pnr = new Map(rows.map((r) => [r.employee_id, r.employees?.personal_number ?? ""]));

  return (
    <main className="min-h-dvh bg-background px-4 py-5 text-foreground">
      <div className="mx-auto w-full max-w-lg">
        <div className="flex items-center justify-between gap-3">
          <img src={logo} alt="Byggliggaren" className="h-8 w-auto rounded-md object-contain" />
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground"><Link to="/checkin/$token" params={{ token }}><ArrowLeft className="h-4 w-4" />Till incheckningen</Link></Button>
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">Kontrollbesök</h1>
        {project?.found && <p className="mt-1 text-sm text-muted-foreground">{[project.name, project.address].filter(Boolean).join(" · ")}</p>}
        {isLoading && <p className="mt-6 text-sm text-muted-foreground">Laddar…</p>}
        {project && !project.found && <p role="alert" className="mt-6 text-sm text-destructive">Projektet hittades inte. Skanna QR-koden på arbetsplatsens skylt igen.</p>}

        {project?.found && !saved && (
          <section className="mt-5 rounded-lg border border-border bg-card p-4">
            <p className="flex items-start gap-2 text-sm"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />Personalliggaren innehåller namn och personnummer och är därför låst. Den som ansvarar för projektet låser upp den för den här mobilen i {CONTROL_UNLOCK_HOURS} timmar.</p>
            <div className="mt-4"><Label htmlFor="control-note">Ditt namn och myndighet <span className="font-normal text-muted-foreground">(valfritt)</span></Label>
              <Input id="control-note" className="mt-1 h-11 text-base" maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} placeholder="T.ex. Anna Berg, Skatteverket" /></div>
            <Button className="mt-4 h-12 w-full text-base" disabled={busy || !project.active} onClick={() => void onRequest()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}Begär åtkomst till personalliggaren</Button>
            {!project.active && <p className="mt-3 text-sm text-muted-foreground">Projektet är inte aktivt i Byggliggaren.</p>}
            <p className="mt-3 text-xs text-muted-foreground">Projektets ägare och administratörer får ett mejl och en notis direkt. Begäran sparas i projektets logg.</p>
          </section>
        )}

        {saved && state !== "approved" && (
          <section className="mt-5 rounded-lg border border-border bg-card p-4" aria-live="polite">
            {(!state || state === "pending") && <>
              <p className="flex items-center gap-2 text-base font-semibold"><Loader2 className="h-4 w-4 animate-spin text-primary" />Väntar på upplåsning</p>
              <p className="mt-2 text-sm text-muted-foreground">{saved.notified > 0 ? `Mejl och notis har gått till ${saved.notified === 1 ? "projektets ansvariga" : `${saved.notified} ansvariga i projektet`}.` : "Projektet saknar kontaktuppgifter till en ansvarig."} Sidan öppnar listan av sig själv när någon av dem låser upp.</p>
              {saved.phone ? <>
                <Button asChild className="mt-4 h-12 w-full text-base"><a href={controlSmsHref(saved.phone, saved.smsBody)}><MessageSquare className="h-4 w-4" />Skicka sms till ansvarig</a></Button>
                <p className="mt-2 text-xs text-muted-foreground">Sms:et skickas från din egen mobil med en färdig text och länk. Du kan också ringa <a className="underline" href={`tel:${saved.phone}`}>{saved.phone}</a>.</p>
              </> : <p className="mt-3 text-xs text-muted-foreground">Projektet har inget mobilnummer inlagt för kontrollbesök. Be någon på arbetsplatsen ringa den som ansvarar för projektet.</p>}
              {nativeApp && <form className="mt-4 border-t border-border pt-4" onSubmit={(e) => { e.preventDefault(); void onPin(); }}>
                <Label htmlFor="control-pin">PIN från projektets ansvariga</Label>
                <div className="mt-2 flex gap-2"><Input id="control-pin" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className="h-11 min-w-0 text-base tabular-nums" /><Button type="submit" className="h-11" disabled={busy || !validControlPin(pin)}>Lås upp</Button></div>
              </form>}
            </>}
            {state === "denied" && <p className="text-sm">Begäran nekades av projektets ansvariga. Kontakta dem för att få personalliggaren på annat sätt.</p>}
            {state === "expired" && <p className="text-sm">Åtkomsten är avslutad. Skicka en ny begäran om du behöver se personalliggaren igen.</p>}
            {(state === "denied" || state === "expired") && <Button variant="outline" className="mt-4 h-11 w-full" onClick={startOver}>Ny begäran</Button>}
          </section>
        )}

        {saved && state === "approved" && (
          <section className="mt-5" aria-live="polite">
            <p className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm"><ShieldCheck className="h-4 w-4 shrink-0 text-success" /><span>Upplåst{status?.expiresAt ? ` till kl. ${formatTime(status.expiresAt)}` : ""}. Visningen loggas i projektet.</span></p>
            {!open && <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Hämtar personalliggaren…</p>}
            {open && <>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => downloadXml(skvFilename(open.project), buildSkvXml(open.project, rows, { mode: "total", audits: open.audits }))}><FileCode2 className="h-4 w-4" />Skatteverkets XML-fil</Button>
                <Button variant="outline" onClick={() => exportCsv(rows, { project: open.project, audits: open.audits })}><Download className="h-4 w-4" />CSV</Button>
                <Button variant="ghost" disabled={ledgerLoading} onClick={() => void refetch()}>{ledgerLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Uppdatera</Button>
              </div>
              <h2 className="mt-6 text-sm font-semibold">På plats just nu ({onSite.length})</h2>
              <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card">
                {onSite.map((p) => <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-3 text-sm">
                  <div className="min-w-0"><p className="truncate font-medium">{p.name}</p><p className="truncate text-xs text-muted-foreground">{[pnr.get(p.id), p.company].filter(Boolean).join(" · ")}</p></div>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">in {formatTime(p.inTime)}</span>
                </li>)}
                {!onSite.length && <li className="p-3 text-sm text-muted-foreground">Ingen är incheckad just nu.</li>}
              </ul>
              <h2 className="mt-6 text-sm font-semibold">Dagens in- och utcheckningar ({todays.length})</h2>
              <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card">
                {todays.map((r) => <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-3 text-sm">
                  <div className="min-w-0"><p className="truncate font-medium">{r.employees?.name ?? "Okänd"}</p><p className="truncate text-xs text-muted-foreground">{[r.employees?.personal_number, r.employees?.companies?.name].filter(Boolean).join(" · ")}</p></div>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{r.type === "in" ? "in" : "ut"} {formatTime(r.ts)}</span>
                </li>)}
                {!todays.length && <li className="p-3 text-sm text-muted-foreground">Inga stämplingar idag.</li>}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">Hela historiken med rättelser finns i XML- och CSV-filen. Hämtad {formatDateTime(new Date().toISOString())}.</p>
            </>}
          </section>
        )}
      </div>
    </main>
  );
}
