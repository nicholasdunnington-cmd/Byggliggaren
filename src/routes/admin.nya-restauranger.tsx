import { createFileRoute } from "@tanstack/react-router";
import { DismissLeadButton } from "@/components/admin/DismissLeadButton";
import { ExistingRestaurantsCard } from "@/components/admin/ExistingRestaurantsCard";
import { ExistingRestaurantsList } from "@/components/admin/ExistingRestaurantsList";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, Globe, Loader2, Mail, MapPin, Phone, RefreshCw, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { enrichScbRow, listScbNew, lookupScbContacts, markScbMailed, refreshScbGoogle, runScbSyncNow, saveScbEmail, setScbStatus } from "@/lib/scb-restaurants.functions";
import { isRecentScbLead, orgNrLabel, isFollowupDue, mailtoHref, scbFollowupEmail, mailHtml, scbSearchTerm, scbWelcomeEmail, scbHelpEmail, stuckStage, STUCK_LABELS, SCB_SNI_CODES, SCB_STATUSES, SCB_STATUS_LABELS, type ScbSni, type ScbStatus } from "@/lib/scb-restaurants";

export const Route = createFileRoute("/admin/nya-restauranger")({
  validateSearch: (search: Record<string, unknown>): { period?: string } => ({
    ...(typeof search["period"] === "string" ? { period: search["period"] } : {}),
  }),
  head: () => ({ meta: [{ title: "Nya restauranger (SCB) – Admin" }, { name: "robots", content: "noindex" }] }),
  component: ScbPage,
});

type Data = Awaited<ReturnType<typeof listScbNew>>;
const dt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short", timeStyle: "short" });
const d = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short" });

function isoWeek(date: Date) {
  const t = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y.getTime()) / 86400000 + 1) / 7);
}

function ScbPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const period = search.period === "all" ? "all" : "week";
  const load = useServerFn(listScbNew);
  const run = useServerFn(runScbSyncNow);
  const enrich = useServerFn(enrichScbRow);
  const setStatus = useServerFn(setScbStatus);
  const [data, setData] = useState<Data | null>(null);
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [filter, setFilter] = useState<ScbStatus | "alla" | "fastnade">("alla");
  const [q, setQ] = useState("");

  const reload = useCallback(async () => {
    try { setData(await load()); } catch (e: any) { toast.error(e?.message ?? "Kunde inte läsa listan"); }
  }, [load]);
  const refreshGoogle = useServerFn(refreshScbGoogle);
  const saveEmail = useServerFn(saveScbEmail);
  const markMailed = useServerFn(markScbMailed);
  const [emailDraft, setEmailDraft] = useState<Record<number, string>>({});
  const lookup = useServerFn(lookupScbContacts);
  const [lookupMsg, setLookupMsg] = useState<string | null>(null);
  const checkGoogle = useCallback(() =>
    refreshGoogle().then((r) => { if (r.found) toast.success(`Google hittade ${r.found} nya e-postadresser`); return reload(); }).catch(() => {}),
  [refreshGoogle, reload]);
  useEffect(() => { checkGoogle(); }, [checkGoogle]);
  const googleRunning = ["running", "importing"].includes(data?.runs[0]?.apify_status ?? "");
  useEffect(() => {
    if (!googleRunning) return;
    const t = setInterval(checkGoogle, 30000);
    return () => clearInterval(t);
  }, [googleRunning, checkGoogle]);

  async function lookupAll() {
    setLookupMsg("Hämtar kontaktuppgifter från SCB…");
    try {
      for (let i = 0; i < 50; i++) {
        const r = await lookup();
        if (r.remaining > 0) { setLookupMsg(`Hämtar kontaktuppgifter från SCB… ${r.remaining} kvar`); continue; }
        if (r.alreadyRunning) toast.message("En Google-sökning pågår redan – resultatet läses in automatiskt.");
        else if (r.google) toast.success(`Google söker e-post för ${r.google} ställen. Det tar några minuter.`);
        else toast.success("Kontaktuppgifterna är hämtade. Inga ställen behöver sökas på Google.");
        break;
      }
      await reload();
    } catch (e: any) { toast.error(e?.message ?? "Sökningen misslyckades"); }
    finally { setLookupMsg(null); }
  }

  async function openMail(r: any, kind: "welcome" | "followup" | "help") {
    const st = stuckStage(r);
    const m = kind === "help" && st ? scbHelpEmail(r, st) : kind === "welcome" ? scbWelcomeEmail(r) : scbFollowupEmail(r);
    // Gmail-appen i iPhone tar bort radbrytningar i förifyllda mejl; texten läggs därför även i urklipp.
    try { await navigator.clipboard.writeText(m.body); toast.success("Texten är även kopierad – klistra in den om styckena slagits ihop"); } catch { /* urklipp ej tillgängligt */ }
    window.location.href = mailtoHref(r.email, m);
    try { await markMailed({ data: { cfarNr: r.cfar_nr, kind } }); await reload(); } catch { /* utkastet är redan öppnat */ }
  }
  async function copyMail(r: any, kind: "welcome" | "followup" | "help") {
    const st = stuckStage(r);
    const m = kind === "help" && st ? scbHelpEmail(r, st) : kind === "welcome" ? scbWelcomeEmail(r) : scbFollowupEmail(r);
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({
          "text/plain": new Blob([m.body], { type: "text/plain" }),
          "text/html": new Blob([mailHtml(m.body)], { type: "text/html" }),
        })]);
      } else await navigator.clipboard.writeText(m.body);
      toast.success("Mejltexten är kopierad med klickbar länk");
      await markMailed({ data: { cfarNr: r.cfar_nr, kind } }); await reload();
    } catch { toast.error("Kunde inte kopiera"); }
  }
  async function doSaveEmail(cfarNr: number) {
    try { await saveEmail({ data: { cfarNr, email: emailDraft[cfarNr] ?? "" } }); setEmailDraft((p) => ({ ...p, [cfarNr]: "" })); await reload(); }
    catch (e: any) { toast.error(e?.message ?? "Kunde inte spara"); }
  }

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data?.rows ?? []).filter((r: any) =>
      (period === "all" || isRecentScbLead(r.first_seen_at)) &&
      (filter === "alla" || (filter === "fastnade" ? !!stuckStage(r) : r.status === filter)) &&
      (!s || [r.name, r.company_name, r.city, r.street].some((v) => v?.toLowerCase().includes(s))));
  }, [data, filter, q, period]);

  async function syncNow() {
    setRunning(true);
    try {
      const r = await run();
      toast.success(r.baseline
        ? `Startlista sparad: ${r.total} ställen. Nästa körning visar nytillkomna.`
        : `Klart: ${r.newCount} nytillkomna av ${r.total} aktiva ställen.`);
      await reload();
    } catch (e: any) { toast.error(e?.message ?? "Hämtningen misslyckades"); }
    finally { setRunning(false); }
  }

  async function doEnrich(cfarNr: number) {
    setBusy(cfarNr);
    try { await enrich({ data: { cfarNr } }); await reload(); }
    catch (e: any) { toast.error(e?.message ?? "Kunde inte hämta uppgifter"); }
    finally { setBusy(null); }
  }

  async function changeStatus(cfarNr: number, status: ScbStatus) {
    try { await setStatus({ data: { cfarNr, status } }); await reload(); }
    catch (e: any) { toast.error(e?.message ?? "Kunde inte spara"); }
  }

  const last = data?.runs[0];
  const all = data?.rows ?? [];
  const funnel = {
    mailed: all.filter((r: any) => r.contacted_at).length,
    opened: all.filter((r: any) => r.invite_opened_at).length,
    started: all.filter((r: any) => r.signup_started_at).length,
    signedIn: all.filter((r: any) => r.signed_in_at).length,
    registered: all.filter((r: any) => r.registered_at).length,
    stuck: all.filter((r: any) => stuckStage(r)).length,
  };
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Nya restauranger, caféer och barer (SCB)</CardTitle>
          <CardDescription>
            Hämtar alla aktiva ställen inom restaurang, mobil restaurang, bar, konditori och bageri från SCB:s företagsregister varje måndag morgon
            och visar de som inte fanns vid förra hämtningen. Pizzerior och caféer ingår i SCB:s restaurangkod. Ställen som startade för mer än 90 dagar sedan blir Ej intressant.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3 text-sm">
          <Button onClick={syncNow} disabled={running}>
            {running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            {running ? "Hämtar från SCB (ca 1 min)…" : "Hämta nu"}
          </Button>
          <Button variant="outline" onClick={lookupAll} disabled={!!lookupMsg || googleRunning}>
            {lookupMsg || googleRunning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
            {lookupMsg ?? (googleRunning ? "Google söker…" : "Sök kontaktuppgifter")}
          </Button>
          <span className="text-muted-foreground">
            {data ? `${data.total.toLocaleString("sv-SE")} ställen sparade.` : "Laddar…"}
            {last && ` Senast: ${dt.format(new Date(last.started_at))} – ${last.status === "done"
              ? last.baseline ? "startlista sparad" : `${last.new_count} nya`
              : last.status === "failed" ? `misslyckades (${last.error})` : "pågår"}.`}
            {last?.apify_status === "running" && " Google söker e-post till nya ställen…"}
            {last?.apify_status === "done" && ` Google hittade ${last.apify_found ?? 0} e-postadresser.`}
          </span>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Var kunderna fastnar</CardTitle>
          <CardDescription>Steg för steg från mejl till sparad verksamhet. Fastnade = inget nytt steg på minst två timmar.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-6">
          {([["Mejlade", funnel.mailed], ["Öppnade länken", funnel.opened], ["Påbörjade registrering", funnel.started], ["Loggade in", funnel.signedIn], ["Sparade verksamhet", funnel.registered]] as const).map(([l, v]) => (
            <div key={l} className="rounded-md border p-2"><div className="text-xl font-semibold">{v}</div><div className="text-muted-foreground">{l}</div></div>
          ))}
          <button type="button" onClick={() => setFilter("fastnade")} className="rounded-md border border-destructive p-2 text-left">
            <div className="text-xl font-semibold text-destructive">{funnel.stuck}</div><div className="text-muted-foreground">Kräver åtgärd</div>
          </button>
        </CardContent>
      </Card>

      <Card data-testid="new-restaurants-list">
        <CardHeader>
          <CardTitle>Mejla nya restauranger</CardTitle>
          <CardDescription>Senaste veckan visar ställen som hittats i SCB under de senaste sju dagarna, inte ett bekräftat öppningsdatum. Mejl 1 och Kopiera fungerar som tidigare.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant={period === "week" ? "default" : "outline"} onClick={() => void navigate({ search: (prev) => ({ ...prev, period: "week" }) })}>Senaste veckan</Button>
            <Button size="sm" variant={period === "all" ? "default" : "outline"} onClick={() => void navigate({ search: (prev) => ({ ...prev, period: "all" }) })}>Alla nytillkomna</Button>
            <span className="text-sm text-muted-foreground" aria-live="polite">{data ? `${rows.length} ställen visas` : "Laddar…"}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(["alla", ...SCB_STATUSES] as const).map((s) => (
              <Button key={s} size="sm" variant={filter === s ? "default" : "outline"} onClick={() => setFilter(s)}>
                {s === "alla" ? "Alla" : SCB_STATUS_LABELS[s]}
              </Button>
            ))}
            <Button size="sm" variant={filter === "fastnade" ? "destructive" : "outline"} onClick={() => setFilter("fastnade")}>Kräver åtgärd ({funnel.stuck})</Button>
            <div className="relative ml-auto">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input className="pl-8 w-56" placeholder="Sök namn eller ort" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {!data ? "Laddar…" : period === "week" ? "Inga nya ställen matchar urvalet senaste veckan. Välj Alla nytillkomna för äldre träffar." : data.total ? "Inga nytillkomna ställen matchar urvalet." : "Klicka på Hämta nu för att spara en första startlista."}
            </p>
          ) : (
            <ul className="divide-y">
              {rows.map((r: any) => (
                <li key={r.cfar_nr} className="py-3 flex flex-wrap gap-3 justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="font-medium">
                      {r.name || r.company_name || "Namn saknas"}
                      <Badge variant="secondary" className="ml-2">{SCB_SNI_CODES[r.sni as ScbSni] ?? r.sni}</Badge>
                      <Badge variant="outline" className="ml-1">v. {isoWeek(new Date(r.first_seen_at))}</Badge>
                      {r.ad_blocked && <Badge variant="destructive" className="ml-1">Reklamspärr</Badge>}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {r.name && r.company_name && r.company_name !== r.name ? `${r.company_name} · ` : ""}
                      {orgNrLabel(r.pe_org_nr)}
                      {r.start_date && ` · startade ${r.start_date}`}
                    </div>
                    <div className="text-sm flex flex-wrap gap-3">
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{[r.street, r.post_nr, r.city].filter(Boolean).join(", ")}</span>
                      {r.phone && !r.phone_blocked && <a className="inline-flex items-center gap-1 underline" href={`tel:${r.phone}`}><Phone className="h-3.5 w-3.5" />{r.phone}</a>}
                      {r.email && !r.email_blocked && <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{r.email}{r.email_source && r.email_source !== "scb" && <span className="text-xs text-muted-foreground">({r.email_source === "google" ? "från Google" : "manuell"})</span>}</span>}
                      {r.website && <a className="inline-flex items-center gap-1 underline" href={r.website} target="_blank" rel="noreferrer"><Globe className="h-3.5 w-3.5" />Webbplats</a>}
                      <a className="inline-flex items-center gap-1 underline" target="_blank" rel="noreferrer" href={`https://www.google.com/search?q=${encodeURIComponent(scbSearchTerm(r))}`}><Search className="h-3.5 w-3.5" />Sök på Google</a>
                      {r.google_checked_at && !r.email && <span className="text-muted-foreground">Ingen e-post hittad på Google</span>}
                    </div>
                    {!r.email && !r.ad_blocked && (
                      <div className="flex gap-2 pt-1">
                        <Input className="h-8 w-60" type="email" placeholder="Klistra in e-post" value={emailDraft[r.cfar_nr] ?? ""}
                          onChange={(e) => setEmailDraft((p) => ({ ...p, [r.cfar_nr]: e.target.value }))} />
                        <Button size="sm" variant="outline" disabled={!emailDraft[r.cfar_nr]} onClick={() => doSaveEmail(r.cfar_nr)}>Spara</Button>
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground">
                      Hittad {d.format(new Date(r.first_seen_at))}
                      {r.contacted_at && ` · Mejl 1 ${d.format(new Date(r.contacted_at))}`}
                      {r.followup_sent_at && ` · Uppföljning ${d.format(new Date(r.followup_sent_at))}`}
                      {r.invite_opened_at && ` · Öppnade startlänken ${d.format(new Date(r.invite_opened_at))}`}
                      {r.signup_started_at && ` · Påbörjade registrering ${dt.format(new Date(r.signup_started_at))}`}
                      {r.signed_in_at && ` · Loggade in ${dt.format(new Date(r.signed_in_at))}`}
                      {r.help_sent_at && ` · Hjälpmejl ${d.format(new Date(r.help_sent_at))}`}
                      {r.registered_at && ` · Registrerade sig ${d.format(new Date(r.registered_at))}`}
                      {isFollowupDue(r) && <Badge className="ml-2">Dags för uppföljning</Badge>}
                      {stuckStage(r) && <Badge variant="destructive" className="ml-2">{STUCK_LABELS[stuckStage(r)!]}</Badge>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    {!r.enriched_at && (
                      <Button size="sm" variant="outline" disabled={busy === r.cfar_nr} onClick={() => doEnrich(r.cfar_nr)}>
                        {busy === r.cfar_nr ? <Loader2 className="h-4 w-4 animate-spin" /> : "Hämta kontaktuppgifter"}
                      </Button>
                    )}
                    {stuckStage(r) && !r.ad_blocked && (
                      <>
                        {r.phone && !r.phone_blocked && <Button size="sm" variant="destructive" asChild><a href={`tel:${r.phone}`}><Phone className="mr-1 h-4 w-4" />Ring</a></Button>}
                        <Button size="sm" variant="destructive" disabled={!r.email} onClick={() => openMail(r, "help")}><Mail className="mr-1 h-4 w-4" />Hjälpmejl</Button>
                        <Button size="sm" variant="outline" onClick={() => copyMail(r, "help")} title="Kopiera hjälpmejlet"><Copy className="h-4 w-4" /></Button>
                      </>
                    )}
                    {!r.ad_blocked && (() => {
                      const kind = r.contacted_at ? "followup" : "welcome";
                      if (kind === "followup" && r.followup_sent_at) return null;
                      return (
                        <>
                          <Button size="sm" disabled={!r.email} onClick={() => openMail(r, kind)}>
                            <Mail className="mr-1 h-4 w-4" />{kind === "welcome" ? "Mejl 1" : "Uppföljning"}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => copyMail(r, kind)} title="Kopiera mejlet">
                            <Copy className="h-4 w-4" />
                          </Button>
                        </>
                      );
                    })()}
                    <select className="h-9 rounded-md border bg-background px-2 text-sm" value={r.status}
                      onChange={(e) => changeStatus(r.cfar_nr, e.target.value as ScbStatus)}>
                      {SCB_STATUSES.map((s) => <option key={s} value={s}>{SCB_STATUS_LABELS[s]}</option>)}
                    </select>
                    <DismissLeadButton source="restaurang" id={r.cfar_nr} name={r.name || r.company_name || "Stället"} onChange={() => void reload()} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ExistingRestaurantsCard />
      <ExistingRestaurantsList />
    </div>
  );
}
