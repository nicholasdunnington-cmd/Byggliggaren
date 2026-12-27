import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Loader2, Mail, Phone, RefreshCw, RotateCcw, Send, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { LeadSearch } from "@/components/admin/LeadSearch";
import { WarmLeads } from "@/components/admin/WarmLeads";
import { OutreachReplyStatus } from "@/components/admin/OutreachReplyStatus";
import { LEAD_SOURCES, followupWithOriginal, originalEmail, toLeadItem } from "@/lib/lead-followups";
import {
  MAIL_TYPE_LABELS, OUTREACH_DAILY_DEFAULT, OUTREACH_DAILY_MAX, OUTREACH_END_HOUR, OUTREACH_FOLLOWUP_DAILY_MAX, OUTREACH_PLAN_DAYS_AHEAD,
  OUTREACH_SOURCE_KEYS, OUTREACH_START_HOUR, QUEUE_STATUS_LABELS, SENDER_LABELS,
  EK_OUTREACH_DAILY_MAX, OUTREACH_GROUPS, addDays, applyFirstMailFilter, clampDailyMax, fillDays, groupDailyMax, isOutreachSource, nextSendDate, outreachGroupOf, pendingByDateFor, planDays, senderKeyFor, stockholmDate,
  type OutreachMailType, type OutreachSource, type QueueStatus, type SenderKey,
} from "@/lib/outreach-schedule";
import { craftEmail, type CraftVariant } from "@/lib/craft-leads";
import { getOutreachSenders, planOutreach, sendOutreachTestMail } from "@/lib/outreach.functions";

type OutreachTab = "forsta" | "uppfoljning" | "sok" | "ring";
export const Route = createFileRoute("/admin/utskick")({
  validateSearch: (search: Record<string, unknown>): { tab: OutreachTab } => ({
    tab: search.tab === "uppfoljning" || search.tab === "sok" || search.tab === "ring" ? search.tab : "forsta",
  }),
  head: () => ({ meta: [
    { title: "Utskick & uppföljning – Admin" },
    { name: "description", content: "Administrera förstamejl, automatiska uppföljningar och företagssök i leadslistorna." },
    { property: "og:title", content: "Utskick & uppföljning – Admin" },
    { property: "og:description", content: "Administrera förstamejl, automatiska uppföljningar och företagssök i leadslistorna." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: OutreachPage,
});

const db = supabase as any;
type QueueRow = {
  id: string; source: string; lead_id: string; lead_name: string; to_email: string; send_date: string; scheduled_at: string;
  mail_variant: CraftVariant | null; status: QueueStatus; error: string | null; sent_at: string | null; mail_type: OutreachMailType;
};
type Senders = Record<SenderKey, string | null>;
type MailView = { row: QueueRow; loading: boolean; subject?: string; body?: string; phone?: string | null; error?: string };

const timeFmt = new Intl.DateTimeFormat("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
const dayFmt = new Intl.DateTimeFormat("sv-SE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Stockholm" });
const dayLabel = (date: string) => dayFmt.format(new Date(`${date}T12:00:00Z`));
const hours = `${String(OUTREACH_START_HOUR).padStart(2, "0")}–${OUTREACH_END_HOUR}`;
const STATUS_STYLE: Record<QueueStatus, string> = {
  planerad: "bg-primary/10 text-primary", skickar: "bg-primary/10 text-primary", skickad: "bg-green-500/15 text-green-700",
  misslyckad: "bg-destructive/10 text-destructive", avbruten: "bg-muted text-muted-foreground", hoppad: "bg-muted text-muted-foreground",
};

function OutreachPage() {
  const fetchSenders = useServerFn(getOutreachSenders);
  const plan = useServerFn(planOutreach);
  const testMail = useServerFn(sendOutreachTestMail);
  const initialTab = Route.useSearch().tab;

  const [tab, setTab] = useState<OutreachTab>(initialTab);
  const [senders, setSenders] = useState<Senders | null>(null);
  const [counts, setCounts] = useState<Partial<Record<OutreachSource, number>>>({});
  const [picked, setPicked] = useState<Set<OutreachSource>>(new Set());
  const [date, setDate] = useState(() => nextSendDate());
  const [max, setMax] = useState(String(OUTREACH_DAILY_DEFAULT));
  const [draft, setDraft] = useState<CraftVariant | null>(null);
  const [abResults, setAbResults] = useState<{ variant: CraftVariant; sent: number; declined: number; registered: number }[] | null>(null);
  const [queue, setQueue] = useState<QueueRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [view, setView] = useState<MailView | null>(null);

  /** Samma mall som används vid sändning; uppföljningen innehåller alltid ursprungsmejlet längst ner. */
  async function openMail(row: QueueRow) {
    setView({ row, loading: true });
    const fail = (error: string) => setView((v) => (v?.row.id === row.id ? { row, loading: false, error } : v));
    if (!isOutreachSource(row.source)) return fail("Listan finns inte längre.");
    const def = LEAD_SOURCES[row.source];
    const { data, error } = await db.from(def.table).select(def.select).eq(def.idCol, def.idCol === "cfar_nr" ? Number(row.lead_id) : row.lead_id).maybeSingle();
    if (error) return fail(error.message);
    if (!data) return fail("Leadet finns inte kvar i listan, så mejlet kan inte visas.");
    const item = toLeadItem(row.source, row.source === "hantverkare" && row.mail_type === "forsta" ? { ...data, outreach_variant: row.mail_variant } : data);
    const mail = row.mail_type === "uppfoljning" ? followupWithOriginal(item) : originalEmail(item);
    if (!mail.subject || !mail.body) return fail("Det finns inget färdigt mejl för den här listan.");
    setView((v) => (v?.row.id === row.id ? { row, loading: false, subject: mail.subject, body: mail.body, phone: item.phone } : v));
  }

  const today = stockholmDate();
  const load = useCallback(async () => {
    const [q] = await Promise.all([
      // Resultaten aggregeras över hela historiken, inte bara den visade listan.

      (async () => {
        // Hämta hela historiken: skickade mejl ska inte försvinna ur listan efter några dagar.
        const all: QueueRow[] = [];
        for (let from = 0; from < 50000; from += 1000) {
          const { data, error } = await db.from("outreach_queue").select("id,source,lead_id,lead_name,to_email,send_date,scheduled_at,status,error,sent_at,mail_type,mail_variant")
            .order("scheduled_at", { ascending: true }).order("id", { ascending: true }).range(from, from + 999);
          if (error) return { data: null, error };
          all.push(...(data ?? []));
          if ((data ?? []).length < 1000) break;
        }
        return { data: all, error: null };
      })(),
      ...OUTREACH_SOURCE_KEYS.map(async (k) => {
        const { count, error } = await applyFirstMailFilter(db.from(LEAD_SOURCES[k].table).select(LEAD_SOURCES[k].idCol, { count: "exact", head: true }), k);
        if (error) { console.error(k, error); return; }
        setCounts((p) => ({ ...p, [k]: count ?? 0 }));
      }),
    ]);
    if (q.error) toast.error(q.error.message); else setQueue(q.data ?? []);
    const stats = await db.from("craft_outreach_ab_results").select("variant,sent,declined,registered");
    if (stats.error) { setAbResults(null); toast.error(stats.error.message); } else setAbResults(stats.data ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { fetchSenders().then(setSenders).catch(() => setSenders({ byggliggaren: null, restaurangboken: null, entreprenadkoll: null })); }, [fetchSenders]);
  const onRepliesChanged = useCallback(() => { void load(); }, [load]);

  const pendingBySource = useMemo(() => {
    const c: Partial<Record<string, number>> = {};
    for (const r of queue ?? []) if (r.mail_type === "forsta" && (r.status === "planerad" || r.status === "skickar")) c[r.source] = (c[r.source] ?? 0) + 1;
    return c;
  }, [queue]);
  const daysByType = useMemo(() => {
    const maps: Record<OutreachMailType, Map<string, QueueRow[]>> = { forsta: new Map(), uppfoljning: new Map() };
    for (const r of queue ?? []) maps[r.mail_type].set(r.send_date, [...(maps[r.mail_type].get(r.send_date) ?? []), r]);
    return {
      forsta: [...maps.forsta.entries()].sort((a, b) => b[0].localeCompare(a[0])),
      uppfoljning: [...maps.uppfoljning.entries()].sort((a, b) => b[0].localeCompare(a[0])),
    };
  }, [queue]);
  const scheduledFollowups = useMemo(() => new Set(
    (queue ?? []).filter((r) => r.mail_type === "uppfoljning" && ["planerad", "skickar", "skickad"].includes(r.status)).map((r) => `${r.source}:${r.lead_id}`),
  ), [queue]);

  const toggle = (k: OutreachSource, on: boolean) => setPicked((p) => { const n = new Set(p); if (on) n.add(k); else n.delete(k); return n; });
  const available = (k: OutreachSource) => Math.max(0, (counts[k] ?? 0) - (pendingBySource[k] ?? 0));
  const pickedTotal = [...picked].reduce((n, k) => n + available(k), 0);
  const preview = useMemo(() => {
    const pending = (queue ?? []).filter((r) => r.mail_type === "forsta" && (r.status === "planerad" || r.status === "skickar"));
    const perDay = new Map<string, number>();
    // Samma uppdelning som vid planeringen: Entreprenadkolls lista har egen kvot och går bara vardagar.
    for (const group of OUTREACH_GROUPS) {
      const total = [...picked].filter((k) => outreachGroupOf(k) === group).reduce((n, k) => n + Math.max(0, (counts[k] ?? 0) - (pendingBySource[k] ?? 0)), 0);
      const days = planDays(date, groupDailyMax(group, clampDailyMax(max)), pendingByDateFor(pending, group), new Date(), group === "entreprenadkoll");
      for (const p of fillDays(Array.from({ length: total }), days)) perDay.set(p.date, (perDay.get(p.date) ?? 0) + 1);
    }
    return [...perDay].sort((a, b) => a[0].localeCompare(b[0]));
  }, [queue, picked, counts, pendingBySource, date, max]);
  const willPlan = preview.reduce((n, [, c]) => n + c, 0);
  const daysText = (list: [string, number][]) => list.map(([d, c]) => `${dayLabel(d)} (${c})`).join(", ");

  async function onPlan() {
    setBusy("plan");
    try {
      const res = await plan({ data: { sources: [...picked], date, max: clampDailyMax(max) } });
      if (!res.ok) toast.error(res.error);
      else if (res.planned === 0) toast.info("Inga nya leads att planera i de valda listorna.");
      else {
        toast.success(res.days.length > 1
          ? `${res.planned} mejl planerade kl. ${hours} på ${res.days.length} dagar: ${daysText(res.days.map((d) => [d.date, d.count]))}.`
          : `${res.planned} mejl planerade ${dayLabel(res.days[0]?.date ?? date)} kl. ${hours}.`);
        setPicked(new Set()); setOpen(`forsta:${res.days[0]?.date ?? date}`);
      }
      await load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Kunde inte planera"); }
    setBusy(null);
  }
  async function onTest(k: SenderKey) {
    setBusy(`test-${k}`);
    try {
      const res = await testMail({ data: { sender: k } });
      if (res.ok) toast.success(`Testmejlet skickades till ${res.to}. Titta i inkorgen.`); else toast.error(res.error ?? "Testmejlet kunde inte skickas");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Testmejlet kunde inte skickas"); }
    setBusy(null);
  }
  async function setStatus(match: { id?: string; date?: string; mailType?: OutreachMailType }, from: QueueStatus, patch: Record<string, unknown>, done: string) {
    let q = db.from("outreach_queue").update(patch).eq("status", from);
    q = match.id ? q.eq("id", match.id) : q.eq("send_date", match.date).eq("mail_type", match.mailType);
    const { error } = await q;
    if (error) toast.error(error.message); else toast.success(done);
    await load();
  }

  function renderQueue(mailType: OutreachMailType) {
    const days = daysByType[mailType];
    return (
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="text-base">Planerat och skickat</CardTitle>
            <CardDescription>{MAIL_TYPE_LABELS[mailType]} · både kommande och tidigare utskick sparas i listan.</CardDescription>
          </div>
          <Button size="sm" variant="outline" onClick={() => void load()}><RefreshCw /> Uppdatera</Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {!queue ? <p className="text-sm text-muted-foreground">Laddar…</p> : days.length === 0 ? (
            <p className="text-sm text-muted-foreground">{mailType === "forsta" ? "Inget är planerat. Kryssa i listor ovan för att schemalägga." : "Inga uppföljningar finns i kön ännu."}</p>
          ) : days.map(([d, rows]) => {
            const by = (s: QueueStatus) => rows.filter((r) => r.status === s).length;
            const planned = by("planerad");
            const openKey = `${mailType}:${d}`;
            return (
              <div key={openKey} className="rounded-md border border-border">
                <div className="flex flex-wrap items-center gap-2 px-3 py-2">
                  <button type="button" className="min-w-0 flex-1 text-left text-sm font-medium first-letter:uppercase" aria-expanded={open === openKey} onClick={() => setOpen(open === openKey ? null : openKey)}>
                    {dayLabel(d)} <span className="font-normal text-muted-foreground">· {rows.length} mejl</span>
                  </button>
                  {(Object.keys(QUEUE_STATUS_LABELS) as QueueStatus[]).filter((s) => by(s) > 0).map((s) => (
                    <Badge key={s} className={STATUS_STYLE[s]}>{QUEUE_STATUS_LABELS[s]} {by(s)}</Badge>
                  ))}
                  {planned > 0 && (
                    <Button size="sm" variant="outline" onClick={() => void setStatus({ date: d, mailType }, "planerad", { status: "avbruten" }, `${planned} planerade mejl avbröts.`)}>
                      <X /> Avbryt planerade
                    </Button>
                  )}
                </div>
                {open === openKey && (
                  <ul className="divide-y divide-border border-t border-border text-sm">
                    {rows.map((r) => (
                      <li key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2">
                        <span className="tabular-nums text-muted-foreground">{timeFmt.format(new Date(r.sent_at ?? r.scheduled_at))}</span>
                        <button type="button" className="min-w-0 rounded-sm text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Visa mejlet till ${r.lead_name || r.to_email}`} onClick={() => void openMail(r)}>
                          <span className="block truncate">{r.lead_name || r.to_email}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {isOutreachSource(r.source) ? LEAD_SOURCES[r.source].label : r.source} · {r.to_email}{r.mail_variant ? ` · Variant ${r.mail_variant}` : ""}{r.error ? ` · ${r.error}` : ""}
                          </span>
                        </button>
                        <span className="flex shrink-0 items-center gap-1">
                          <Badge className={STATUS_STYLE[r.status]}>{QUEUE_STATUS_LABELS[r.status]}</Badge>
                          {r.status === "planerad" && (
                            <Button size="icon" variant="ghost" aria-label={`Avbryt mejlet till ${r.lead_name || r.to_email}`} onClick={() => void setStatus({ id: r.id }, "planerad", { status: "avbruten" }, "Mejlet avbröts.")}><X /></Button>
                          )}
                          {r.status === "misslyckad" && (
                            <Button size="icon" variant="ghost" aria-label={`Försök igen med mejlet till ${r.lead_name || r.to_email}`}
                              onClick={() => void setStatus({ id: r.id }, "misslyckad", { status: "planerad", attempts: 0, error: null, scheduled_at: new Date().toISOString() }, "Mejlet ligger i kön igen.")}><RotateCcw /></Button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CalendarClock className="h-5 w-5" /> Utskick &amp; uppföljning</CardTitle>
          <CardDescription>
            Förstamejl och automatiska uppföljningar går från ditt eget e-postkonto. Varje mottagare visas i listan med mejltext och status, och svaren kommer till din vanliga inkorg.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {(Object.keys(SENDER_LABELS) as SenderKey[]).map((k) => (
            <div key={k} className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{SENDER_LABELS[k]}:</span>
              {!senders ? <span className="text-muted-foreground">Kontrollerar…</span> : senders[k] ? (
                <>
                  <span>{senders[k]}</span>
                  {k === "restaurangboken" && senders[k] === senders.byggliggaren && <span className="text-muted-foreground">(samma konto som Byggliggaren)</span>}
                  <Button size="sm" variant="outline" disabled={busy === `test-${k}`} onClick={() => void onTest(k)}>
                    {busy === `test-${k}` ? <Loader2 className="animate-spin" /> : <Send />} Skicka testmejl till mig själv
                  </Button>
                </>
              ) : <span className="text-muted-foreground">{k === "entreprenadkoll" ? "Inget konto inlagt ännu. Listan kan inte planeras förrän brevlådan på entreprenadkoll.eu är inlagd." : "Mejlas för hand från din egen e-postapp, direkt i respektive lista."}</span>}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Entreprenadkoll · A/B-test</CardTitle>
          <CardDescription>120 förstamejl per helgfri vardag, högst 60 av varje variant. Uppföljning sju vardagar senare; avböjanden, studsar och registrerade konton stoppas.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setDraft("A")}>Visa mejl A · Kundöverenskommelser</Button>
            <Button variant="outline" size="sm" onClick={() => setDraft("B")}>Visa mejl B · Enklare vardag</Button>
          </div>
          <table className="w-full text-left text-sm" aria-label="Entreprenadkolls A/B-resultat">
            <thead><tr className="border-b border-border"><th className="py-2">Variant</th><th>Skickade</th><th>Nej tack</th><th>Registrerade</th></tr></thead>
            <tbody>{(["A", "B"] as CraftVariant[]).map((variant) => {
              const result = abResults?.find((r) => r.variant === variant);
              return <tr key={variant} className="border-b border-border"><th className="py-2">{variant}</th><td>{abResults ? result?.sent ?? 0 : "–"}</td><td>{abResults ? result?.declined ?? 0 : "–"}</td><td>{abResults ? result?.registered ?? 0 : "–"}</td></tr>;
            })}</tbody>
          </table>
          <p className="text-xs text-muted-foreground">Registrerade och Nej tack visar leadens aktuella status, inte öppnade mejl eller betalande kunder. Äldre utskick ingår inte. Vid för få godkända mottagare kan det bli färre än 60 per variant.</p>
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={(v) => setTab(v as OutreachTab)}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="forsta" className="px-1 text-xs sm:px-3 sm:text-sm">Första mejl</TabsTrigger>
          <TabsTrigger value="uppfoljning" className="px-1 text-xs sm:px-3 sm:text-sm">
            Uppföljningar<span className="hidden sm:inline">{queue ? ` (${daysByType.uppfoljning.reduce((n, [, rows]) => n + rows.filter((r) => r.status === "planerad").length, 0)})` : ""}</span>
          </TabsTrigger>
          <TabsTrigger value="sok" className="px-1 text-xs sm:px-3 sm:text-sm">Leadsök</TabsTrigger>
          <TabsTrigger value="ring" className="px-1 text-xs sm:px-3 sm:text-sm">Ring upp</TabsTrigger>
        </TabsList>

        <TabsContent value="forsta" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Välj listor</CardTitle>
              <CardDescription>Antalet är nya leads med e-post som inte är kontaktade, spärrade eller borttagna. Uppföljningen planeras automatiskt efter skickat förstamejl.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="divide-y divide-border rounded-md border border-border">
                {OUTREACH_SOURCE_KEYS.map((k) => {
                  const ready = !!senders?.[senderKeyFor(k)];
                  const n = available(k);
                  return (
                    <li key={k} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2">
                      <Checkbox id={`src-${k}`} checked={picked.has(k)} disabled={!ready || n === 0} onCheckedChange={(v) => toggle(k, v === true)} />
                      <label htmlFor={`src-${k}`} className="min-w-0 text-sm">
                        <span className="font-medium">{LEAD_SOURCES[k].label}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {ready ? `Avsändare ${SENDER_LABELS[senderKeyFor(k)]}` : "Mejlas för hand i listan"}{pendingBySource[k] ? ` · ${pendingBySource[k]} redan planerade` : ""}
                        </span>
                      </label>
                      {ready ? <span className="shrink-0 text-sm tabular-nums">{counts[k] === undefined ? "…" : `${n} st`}</span>
                        : <Link to={LEAD_SOURCES[k].path} className="shrink-0 text-sm text-primary underline underline-offset-2">Öppna listan</Link>}
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Sänddag</span>
                  <Input type="date" className="w-44" min={today} max={addDays(today, OUTREACH_PLAN_DAYS_AHEAD)} value={date} onChange={(e) => setDate(e.target.value)} />
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Högst antal mejl per dag</span>
                  <Input type="number" inputMode="numeric" className="w-28" min={1} max={OUTREACH_DAILY_MAX} value={max} onChange={(e) => setMax(e.target.value)} />
                </label>
                <Button disabled={!picked.size || busy === "plan" || willPlan === 0} onClick={() => void onPlan()}>
                  {busy === "plan" ? <Loader2 className="animate-spin" /> : <CalendarClock />} Planera {willPlan || ""} mejl
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Högst {OUTREACH_DAILY_MAX} förstamejl per dag. Överskottet går till kommande vardagar, upp till sex veckor framåt, och listorna turas om. Röda dagar samt midsommar-, jul- och nyårsafton hoppas alltid över. Små hantverksbolag går från Entreprenadkolls eget konto med egen kvot: {EK_OUTREACH_DAILY_MAX} per vardag (60 A + 60 B), oberoende av antal-fältet ovan, och uppföljning sju vardagar senare.
              </p>
              {preview.length > 1 && <p className="text-sm" data-testid="outreach-preview">Fördelas på {preview.length} dagar: {daysText(preview)}.</p>}
              {picked.size > 0 && willPlan < pickedTotal && (
                <p className="text-sm text-muted-foreground">{pickedTotal - willPlan} leads ryms inte inom sex veckor och ligger kvar i listorna till nästa gång du planerar.</p>
              )}
            </CardContent>
          </Card>
          {renderQueue("forsta")}
        </TabsContent>

        <TabsContent value="uppfoljning" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Automatiskt efter sju dagar</CardTitle>
              <CardDescription>
                Högst {OUTREACH_FOLLOWUP_DAILY_MAX} uppföljningar per vardag kl. {hours} (Entreprenadkoll har egen kvot på 120, sju vardagar efter förstamejlet), med ursprungsmejlet längst ner. Kvoten är helt separat från förstamejlens {OUTREACH_DAILY_MAX}. Nej tack, spärrade och registrerade leads stoppas före sändning. Restaurangmejl som du skickat för hand från listan följs upp för hand där; bara de som gått via utskicket här får automatisk uppföljning.
              </CardDescription>
            </CardHeader>
            <CardContent><OutreachReplyStatus onChanged={onRepliesChanged} /></CardContent>
          </Card>
          {renderQueue("uppfoljning")}
        </TabsContent>

        <TabsContent value="sok" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Leadsök</CardTitle>
              <CardDescription>Sök i alla leadslistor. Telefonnumret kan öppnas direkt för ett samtal; redan schemalagda uppföljningar kan inte skickas en andra gång härifrån.</CardDescription>
            </CardHeader>
            <CardContent><LeadSearch onSent={() => void load()} scheduledFollowups={scheduledFollowups} /></CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ring" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ring upp – visat intresse</CardTitle>
              <CardDescription>De som fått ett mejl, varit inne på sajten i mer än en minut och klickat runt. Nyast besök överst.</CardDescription>
            </CardHeader>
            <CardContent><WarmLeads /></CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!draft} onOpenChange={(o) => { if (!o) setDraft(null); }}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Entreprenadkoll · Mejl {draft}</DialogTitle><DialogDescription>Förhandsvisning – inget mejl skickas.</DialogDescription></DialogHeader>
          {draft && <div className="space-y-3 text-sm"><p className="font-medium">{craftEmail({ name: "" }, draft).subject}</p><div className="whitespace-pre-wrap break-words">{craftEmail({ name: "" }, draft).body}</div></div>}
        </DialogContent>
      </Dialog>

      <Dialog open={!!view} onOpenChange={(o) => { if (!o) setView(null); }}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          {view && (
            <>
              <DialogHeader>
                <DialogTitle className="text-left">{view.row.lead_name || view.row.to_email}</DialogTitle>
                <DialogDescription className="text-left">
                  {MAIL_TYPE_LABELS[view.row.mail_type]} till {view.row.to_email} · {QUEUE_STATUS_LABELS[view.row.status]} {dayLabel(view.row.send_date)} kl. {timeFmt.format(new Date(view.row.sent_at ?? view.row.scheduled_at))}
                  {view.row.error ? ` · ${view.row.error}` : ""}
                </DialogDescription>
              </DialogHeader>
              {view.phone && <a href={`tel:${view.phone}`} className="flex items-center gap-2 text-sm underline"><Phone className="h-4 w-4" />{view.phone}</a>}
              {!view.phone && !view.loading && <p className="flex items-center gap-2 text-xs text-muted-foreground"><Mail className="h-4 w-4" />Inget telefonnummer finns registrerat.</p>}
              {view.loading ? <p className="text-sm text-muted-foreground">Hämtar mejlet…</p> : view.error ? <p className="text-sm text-destructive">{view.error}</p> : (
                <div className="space-y-3 text-sm">
                  <p><span className="text-muted-foreground">Ämne:</span> <span className="font-medium" data-testid="outreach-mail-subject">{view.subject}</span></p>
                  <div className="whitespace-pre-wrap break-words rounded-md border border-border bg-muted/40 p-3" data-testid="outreach-mail-body">{view.body}</div>
                  {view.row.status !== "planerad" && view.row.status !== "skickar" && (
                    <p className="text-xs text-muted-foreground">Texten visas som mallen ser ut i dag med leadets nuvarande uppgifter.</p>
                  )}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
