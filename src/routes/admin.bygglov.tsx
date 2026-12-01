import { createFileRoute } from "@tanstack/react-router";
import { DismissLeadButton } from "@/components/admin/DismissLeadButton";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, ExternalLink, Loader2, Mail, MapPin, Phone, Search, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { advancePermitRun, cancelPermitRun, collectPermitKommun, startPermitRun } from "@/lib/permit-leads.functions";
import { mailHtml, mailtoHref, niceCase, SCB_STATUSES, SCB_STATUS_LABELS, type ScbStatus } from "@/lib/scb-restaurants";
import {
  followUpDate, formatOrg10, kommunerInLan, LAN_NAMES, PERMIT_BUDGETS_USD, PERMIT_CATEGORIES, PERMIT_FOLLOW_UP_DAYS, PERMIT_KOMMUNER,
  PERMIT_LAN, permitEmail, permitFollowUpEmail, type PermitCategory,
} from "@/lib/permit-leads";

export const Route = createFileRoute("/admin/bygglov")({
  head: () => ({ meta: [
    { title: "Bygglovsleads – Byggliggaren Admin" },
    { name: "description", content: "Hantera beviljade bygglov, byggherrar och kontaktuppgifter i Byggliggarens superadmin." },
    { property: "og:title", content: "Bygglovsleads – Byggliggaren Admin" },
    { property: "og:description", content: "Bygglov och kvalificerade byggherrekontakter för Byggliggaren." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: PermitLeadsPage,
});

type Row = {
  id: string; kommun: string; lan: string; fastighet: string; title: string; category: PermitCategory; case_nr: string | null;
  decision_date: string | null; published_date: string | null; source_url: string | null; owner_name: string | null; org_nr: string | null;
  owner_evidence: string | null; email: string | null; phone: string | null; contact_source: string | null; status: string;
  contacted_at: string | null; follow_up_at: string | null; followed_up_at: string | null; invite_token: string;
  invite_opened_at: string | null; registered_at: string | null;
};
type RunRow = { id: string; lan: string; status: string; days: number; budget_usd: number; spent_usd: number; found_count: number; qualified_count: number; created_at: string; error: string | null };
type Summary = Awaited<ReturnType<typeof advancePermitRun>>;

const d = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short" });
const usd = (v: number) => `${v.toFixed(2)} USD (≈ ${Math.round(v * 11)} kr)`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const STAGE_TEXT: Record<string, string> = {
  collecting: "Förbereder sökningen…", starting: "Startar Google-sökningen…",
  discovery: "Söker kungörelser på kommunernas egna webbplatser…", owners: "Söker byggherrar på Google…",
  orgnr: "Söker organisationsnummer…", scb_wait: "Kontrollerar bolagen i SCB…", scb_wait_claimed: "Kontrollerar bolagen i SCB…",
  contact: "Söker kontaktuppgifter för bolag utan e-post i SCB…", finishing: "Hämtar de sista kontaktuppgifterna…",
};
const stageText = (s: string) => STAGE_TEXT[s] ?? (s.endsWith("_import") ? "Läser resultaten…" : "Arbetar…");
const lanLabel = (l: string) => (l === "alla" ? `Alla ${PERMIT_KOMMUNER.length} kommuner` : LAN_NAMES[l] ?? l);

function PermitLeadsPage() {
  const start = useServerFn(startPermitRun);
  const collect = useServerFn(collectPermitKommun);
  const advance = useServerFn(advancePermitRun);
  const cancel = useServerFn(cancelPermitRun);
  const [lan, setLan] = useState("alla");
  const [days, setDays] = useState(14);
  const [budget, setBudget] = useState(2);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [runs, setRuns] = useState<RunRow[]>([]);
  const [fLan, setFLan] = useState("alla");
  const [fCat, setFCat] = useState("alla");
  const [fStatus, setFStatus] = useState("alla");

  const load = useCallback(async () => {
    const [p, r] = await Promise.all([
      (supabase as any).from("building_permits").select("*").eq("stage", "klar").is("dismissed_at", null).order("decision_date", { ascending: false, nullsFirst: false }).limit(1000),
      (supabase as any).from("building_permit_runs").select("id, lan, status, days, budget_usd, spent_usd, found_count, qualified_count, created_at, error").order("created_at", { ascending: false }).limit(6),
    ]);
    if (p.error) return toast.error(p.error.message);
    setRows(p.data ?? []);
    setRuns((r.data ?? []).map((x: any) => ({ ...x, budget_usd: Number(x.budget_usd), spent_usd: Number(x.spent_usd) })));
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function drive(runId: string, codes: string[] = []) {
    setBusy(true);
    setSummary(null);
    try {
      let notCovered = 0;
      for (const [i, code] of codes.entries()) {
        const k = PERMIT_KOMMUNER.find((x) => x.code === code);
        setProgress(`Läser beviljade bygglov: ${k?.name ?? code} (${i + 1}/${codes.length})`);
        try { const r = await collect({ data: { runId, code } }); if (!r.covered) notCovered++; } catch (e) { console.error(e); }
      }
      if (notCovered) setProgress(`${notCovered} kommuner saknas i bygglovsregistret – söker deras egna webbplatser…`);
      let errors = 0;
      for (;;) {
        let s: Summary;
        try { s = await advance({ data: { runId } }); errors = 0; } catch (e) {
          if (++errors >= 3) throw e;
          await sleep(5000);
          continue;
        }
        setSummary(s);
        if (s.status === "done" || s.status === "failed") break;
        setProgress(`${stageText(s.status)} ${s.found ? `${s.found} relevanta bygglov hittills.` : ""}`);
        await sleep(["discovery", "owners", "orgnr", "contact"].includes(s.status) ? 8000 : 800);
      }
      await load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Sökningen avbröts"); }
    finally { setBusy(false); setProgress(""); }
  }

  async function run() {
    try {
      const r = await start({ data: { lan, days, budgetUsd: budget } });
      await drive(r.id, r.kommuner);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Kunde inte starta"); }
  }

  async function update(r: Row, patch: Partial<Row>) {
    const { error } = await (supabase as any).from("building_permits").update(patch).eq("id", r.id);
    if (error) return toast.error(error.message);
    setRows((prev) => prev?.map((x) => (x.id === r.id ? { ...x, ...patch } : x)) ?? null);
  }
  async function copy(m: { subject: string; body: string }) {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/plain": new Blob([m.body], { type: "text/plain" }),
        "text/html": new Blob([mailHtml(m.body)], { type: "text/html" }),
      })]);
    } catch { await navigator.clipboard.writeText(m.body); }
    toast.success(`Mejlet är kopierat. Ämne: ${m.subject}`);
  }
  function markMailed(r: Row) {
    if (r.status !== "ny") return;
    const now = new Date();
    void update(r, { status: "kontaktad", contacted_at: now.toISOString(), follow_up_at: followUpDate(now) });
  }
  const today = new Date().toISOString().slice(0, 10);
  const due = (r: Row) => r.status === "kontaktad" && !r.followed_up_at && !!r.follow_up_at && r.follow_up_at <= today;

  const shown = useMemo(() => (rows ?? []).filter((r) =>
    (fLan === "alla" || r.lan === fLan) && (fCat === "alla" || r.category === fCat) &&
    (fStatus === "alla" || (fStatus === "folj_upp" ? due(r) : r.status === fStatus))), [rows, fLan, fCat, fStatus]); // eslint-disable-line react-hooks/exhaustive-deps
  const dueCount = (rows ?? []).filter(due).length;
  const unfinished = runs.find((r) => !["done", "failed"].includes(r.status));
  const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Bygglovsleads</CardTitle>
          <CardDescription>
            Beviljade bygglov i alla Sveriges {PERMIT_KOMMUNER.length} kommuner för lager/logistik, industri/produktion, verkstäder, nya flerbostadshus och lägenheter, kontor, handel, skola/vård/omsorg, hotell, idrott och radhus-/parhus-/grupphusprojekt.
            Byggherren söks fram på Google och kontrolleras mot SCB. Bara bolag med e-post visas – privatpersoner, enskilda firmor, stora entreprenörer och bolag med reklamspärr sorteras bort.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs text-muted-foreground space-y-1"><span className="block">Område</span>
              <select className={sel} value={lan} onChange={(e) => setLan(e.target.value)} disabled={busy}>
                <option value="alla">Alla {PERMIT_KOMMUNER.length} kommuner</option>
                {PERMIT_LAN.map((l) => <option key={l} value={l}>{LAN_NAMES[l]} ({kommunerInLan(l).length})</option>)}
              </select>
            </label>
            <label className="text-xs text-muted-foreground space-y-1"><span className="block">Period</span>
              <select className={sel} value={days} onChange={(e) => setDays(Number(e.target.value))} disabled={busy}>
                <option value={14}>Senaste 2 veckorna</option>
                <option value={30}>Senaste 30 dagarna</option>
              </select>
            </label>
            <label className="text-xs text-muted-foreground space-y-1"><span className="block">Maxkostnad per körning</span>
              <select className={sel} value={budget} onChange={(e) => setBudget(Number(e.target.value))} disabled={busy}>
                {PERMIT_BUDGETS_USD.map((b) => <option key={b} value={b}>{usd(b)}</option>)}
              </select>
            </label>
            <Button onClick={run} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Search />} Sök bygglov</Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Kommunerna läses gratis. Bara Google-sökningarna kostar och stoppas vid maxkostnaden; det som inte hinns med sorteras som "Maxkostnaden nådd" och tas med nästa gång.
          </p>
          {busy && <p className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" />{progress || "Arbetar…"}</p>}
          {summary && (
            <div className="rounded-md border border-border p-3 text-sm space-y-1">
              <p><span className="font-semibold">{summary.qualified}</span> nya leads med byggherre och e-post av {summary.found} relevanta bygglov. Kostnad {usd(summary.spentUsd)} av max {usd(summary.budgetUsd)}.</p>
              {Object.keys(summary.rejected).length > 0 && (
                <p className="text-muted-foreground">Bortsorterade: {Object.entries(summary.rejected).map(([k, v]) => `${k} ${v}`).join(" · ")}</p>
              )}
              {summary.note && <p className="text-muted-foreground">{summary.note}</p>}
            </div>
          )}
          {!busy && unfinished && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>En körning ({lanLabel(unfinished.lan)}) blev inte klar.</span>
              <Button size="sm" variant="outline" onClick={() => void drive(unfinished.id)}>Fortsätt</Button>
              <Button size="sm" variant="ghost" onClick={async () => { await cancel({ data: { runId: unfinished.id } }); await load(); }}><X /> Avbryt</Button>
            </div>
          )}
          {runs.length > 0 && (
            <details className="text-xs text-muted-foreground">
              <summary className="cursor-pointer">Senaste körningar</summary>
              <ul className="mt-1 space-y-0.5">
                {runs.map((r) => (
                  <li key={r.id}>{d.format(new Date(r.created_at))} · {lanLabel(r.lan)} · {r.days} dagar · {r.status === "done" ? `${r.qualified_count} leads av ${r.found_count} bygglov` : r.status === "failed" ? `avbruten${r.error ? ` (${r.error})` : ""}` : "pågår"} · {usd(r.spent_usd)}</li>
                ))}
              </ul>
            </details>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <select className={sel} value={fLan} onChange={(e) => setFLan(e.target.value)} aria-label="Län">
          <option value="alla">Alla län</option>
          {PERMIT_LAN.map((l) => <option key={l} value={l}>{LAN_NAMES[l]}</option>)}
        </select>
        <select className={sel} value={fCat} onChange={(e) => setFCat(e.target.value)} aria-label="Projekttyp">
          <option value="alla">Alla projekttyper</option>
          {Object.entries(PERMIT_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className={sel} value={fStatus} onChange={(e) => setFStatus(e.target.value)} aria-label="Status">
          <option value="alla">Alla statusar</option>
          <option value="folj_upp">Dags att följa upp ({dueCount})</option>
          {SCB_STATUSES.map((s) => <option key={s} value={s}>{SCB_STATUS_LABELS[s]}</option>)}
        </select>
        <span className="text-sm text-muted-foreground">{shown.length} leads</span>
      </div>

      {!rows ? <p className="text-sm text-muted-foreground">Laddar…</p> : shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">{rows.length ? "Inga leads matchar filtret." : "Inga bygglovsleads ännu. Välj område och klicka på Sök bygglov."}</p>
      ) : (
        <div className="space-y-2">
          {shown.map((r) => {
            const m = permitEmail(r);
            const f = permitFollowUpEmail(r);
            return (
              <Card key={r.id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{niceCase(r.fastighet)}</span>
                    <span className="text-sm text-muted-foreground flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{r.kommun}</span>
                    <Badge variant="secondary">{PERMIT_CATEGORIES[r.category] ?? r.category}</Badge>
                    {(r.decision_date || r.published_date) && <span className="text-xs text-muted-foreground">Beviljat {d.format(new Date((r.decision_date ?? r.published_date)!))}</span>}
                    {r.invite_opened_at && !r.registered_at && <Badge variant="outline">Öppnade länken</Badge>}
                    {r.registered_at && <Badge>Registrerad</Badge>}
                    {due(r) && <Badge variant="destructive">Dags att följa upp</Badge>}
                  </div>
                  <p className="text-sm">{r.title}{r.case_nr && <span className="text-muted-foreground"> · {r.case_nr}</span>}
                    {r.source_url && <a href={r.source_url} target="_blank" rel="noopener noreferrer" className="ml-2 inline-flex items-center gap-0.5 text-primary underline text-xs">Kungörelse <ExternalLink className="h-3 w-3" /></a>}
                  </p>
                  <div className="text-sm text-muted-foreground space-y-0.5">
                    <div><span className="text-foreground font-medium">{r.owner_name}</span>{r.org_nr && ` · ${formatOrg10(r.org_nr)}`}</div>
                    <div className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{r.email}{r.contact_source && <span className="text-xs">({r.contact_source})</span>}</div>
                    {r.phone && <a className="flex items-center gap-1 underline" href={`tel:${r.phone}`}><Phone className="h-3.5 w-3.5" />{r.phone}</a>}
                    {r.owner_evidence && <div className="text-xs">Källa byggherre: {r.owner_evidence}</div>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {due(r) ? (
                      <>
                        <Button asChild size="sm" onClick={() => void update(r, { followed_up_at: new Date().toISOString() })}><a href={mailtoHref(r.email, f)}><Mail /> Öppna uppföljning</a></Button>
                        <Button size="sm" variant="outline" onClick={() => { void copy(f); void update(r, { followed_up_at: new Date().toISOString() }); }}><Copy /> Kopiera uppföljning</Button>
                      </>
                    ) : (
                      <>
                        <Button asChild size="sm" onClick={() => markMailed(r)}><a href={mailtoHref(r.email, m)}><Mail /> Öppna mejl</a></Button>
                        <Button size="sm" variant="outline" onClick={() => { void copy(m); markMailed(r); }}><Copy /> Kopiera mejl</Button>
                      </>
                    )}
                    <select className="h-8 rounded-md border border-input bg-background px-2 text-sm" value={r.status}
                      onChange={(e) => void update(r, { status: e.target.value as ScbStatus })} aria-label="Status">
                      {SCB_STATUSES.map((s) => <option key={s} value={s}>{SCB_STATUS_LABELS[s]}</option>)}
                    </select>
                    {r.status === "kontaktad" && r.follow_up_at && !r.followed_up_at && !due(r) && (
                      <span className="text-xs text-muted-foreground">Följ upp {d.format(new Date(r.follow_up_at))} ({PERMIT_FOLLOW_UP_DAYS} dagar)</span>
                    )}
                    <DismissLeadButton source="bygglov" id={r.id} name={niceCase(r.fastighet) || "Bygglovet"} onChange={() => void load()} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
