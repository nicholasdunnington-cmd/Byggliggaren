import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Loader2, RefreshCw, RotateCcw, Send, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { LEAD_SOURCES, originalEmail, toLeadItem } from "@/lib/lead-followups";
import {
  OUTREACH_DAILY_DEFAULT, OUTREACH_DAILY_MAX, OUTREACH_END_HOUR, OUTREACH_SOURCE_KEYS, OUTREACH_START_HOUR, QUEUE_STATUS_LABELS, SENDER_LABELS,
  addDays, applyFirstMailFilter, clampDailyMax, fillDays, isOutreachSource, nextSendDate, planDays, senderKeyFor, stockholmDate,
  type OutreachSource, type QueueStatus, type SenderKey,
} from "@/lib/outreach-schedule";
import { getOutreachSenders, planOutreach, sendOutreachTestMail } from "@/lib/outreach.functions";

export const Route = createFileRoute("/admin/utskick")({
  head: () => ({ meta: [{ title: "Schemalagda utskick – Admin" }, { name: "robots", content: "noindex" }] }),
  component: OutreachPage,
});

const db = supabase as any;
type QueueRow = {
  id: string; source: string; lead_id: string; lead_name: string; to_email: string; send_date: string; scheduled_at: string;
  status: QueueStatus; error: string | null; sent_at: string | null;
};
type Senders = Record<SenderKey, string | null>;
type MailView = { row: QueueRow; loading: boolean; subject?: string; body?: string; error?: string };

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

  const [senders, setSenders] = useState<Senders | null>(null);
  const [counts, setCounts] = useState<Partial<Record<OutreachSource, number>>>({});
  const [picked, setPicked] = useState<Set<OutreachSource>>(new Set());
  const [date, setDate] = useState(() => nextSendDate());
  const [max, setMax] = useState(String(OUTREACH_DAILY_DEFAULT));
  const [queue, setQueue] = useState<QueueRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const [view, setView] = useState<MailView | null>(null);

  /** Mejlet återskapas ur leadets uppgifter med samma mall som utskicket använder, så texten är den som går iväg. */
  async function openMail(row: QueueRow) {
    setView({ row, loading: true });
    const fail = (error: string) => setView((v) => (v?.row.id === row.id ? { row, loading: false, error } : v));
    if (!isOutreachSource(row.source)) return fail("Listan finns inte längre.");
    const def = LEAD_SOURCES[row.source];
    const { data, error } = await db.from(def.table).select(def.select).eq(def.idCol, def.idCol === "cfar_nr" ? Number(row.lead_id) : row.lead_id).maybeSingle();
    if (error) return fail(error.message);
    if (!data) return fail("Leadet finns inte kvar i listan, så mejlet kan inte visas.");
    const mail = originalEmail(toLeadItem(row.source, data));
    if (!mail.subject || !mail.body) return fail("Det finns inget färdigt mejl för den här listan.");
    setView((v) => (v?.row.id === row.id ? { row, loading: false, subject: mail.subject, body: mail.body } : v));
  }

  const today = stockholmDate();
  const load = useCallback(async () => {
    const since = addDays(stockholmDate(), -7);
    const [q] = await Promise.all([
      (async () => {
        // En fråga ger högst 1 000 rader, och flera fulla dagar kan ligga planerade.
        const all: QueueRow[] = [];
        for (let from = 0; from < 20000; from += 1000) {
          const { data, error } = await db.from("outreach_queue").select("id,source,lead_id,lead_name,to_email,send_date,scheduled_at,status,error,sent_at")
            .gte("send_date", since).order("scheduled_at", { ascending: true }).order("id", { ascending: true }).range(from, from + 999);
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
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { fetchSenders().then(setSenders).catch(() => setSenders({ byggliggaren: null, restaurangboken: null })); }, [fetchSenders]);

  const pendingBySource = useMemo(() => {
    const c: Partial<Record<string, number>> = {};
    for (const r of queue ?? []) if (r.status === "planerad" || r.status === "skickar") c[r.source] = (c[r.source] ?? 0) + 1;
    return c;
  }, [queue]);
  const days = useMemo(() => {
    const m = new Map<string, QueueRow[]>();
    for (const r of queue ?? []) m.set(r.send_date, [...(m.get(r.send_date) ?? []), r]);
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [queue]);

  const toggle = (k: OutreachSource, on: boolean) => setPicked((p) => { const n = new Set(p); if (on) n.add(k); else n.delete(k); return n; });
  const available = (k: OutreachSource) => Math.max(0, (counts[k] ?? 0) - (pendingBySource[k] ?? 0));
  const pickedTotal = [...picked].reduce((n, k) => n + available(k), 0);
  const preview = useMemo(() => {
    const pendingByDate: Partial<Record<string, number>> = {};
    for (const r of queue ?? []) if (r.status === "planerad" || r.status === "skickar") pendingByDate[r.send_date] = (pendingByDate[r.send_date] ?? 0) + 1;
    const perDay = new Map<string, number>();
    for (const p of fillDays(Array.from({ length: pickedTotal }), planDays(date, clampDailyMax(max), pendingByDate))) perDay.set(p.date, (perDay.get(p.date) ?? 0) + 1);
    return [...perDay];
  }, [queue, pickedTotal, date, max]);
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
        setPicked(new Set()); setOpen(res.days[0]?.date ?? null);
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
  async function setStatus(match: { id?: string; date?: string }, from: QueueStatus, patch: Record<string, unknown>, done: string) {
    let q = db.from("outreach_queue").update(patch).eq("status", from);
    q = match.id ? q.eq("id", match.id) : q.eq("send_date", match.date);
    const { error } = await q;
    if (error) toast.error(error.message); else toast.success(done);
    await load();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CalendarClock className="h-5 w-5" /> Schemalagda utskick</CardTitle>
          <CardDescription>
            Kryssa i de listor som ska få sitt första mejl. Mejlen går ut från ditt eget e-postkonto, jämnt utspridda kl. {hours} från den valda dagen, och svaren kommer till din vanliga inkorg.
            Varje lead markeras som kontaktat när mejlet har gått iväg och dyker upp under <Link to="/admin/uppfoljning" className="underline">uppföljning</Link> efter sju dagar.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {(Object.keys(SENDER_LABELS) as SenderKey[]).map((k) => (
            <div key={k} className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{SENDER_LABELS[k]}:</span>
              {!senders ? <span className="text-muted-foreground">Kontrollerar…</span> : senders[k] ? (
                <>
                  <span>{senders[k]}</span>
                  <Button size="sm" variant="outline" disabled={busy === `test-${k}`} onClick={() => void onTest(k)}>
                    {busy === `test-${k}` ? <Loader2 className="animate-spin" /> : <Send />} Skicka testmejl till mig själv
                  </Button>
                </>
              ) : <span className="text-muted-foreground">Inget e-postkonto inlagt än, så listorna för {SENDER_LABELS[k]} kan inte schemaläggas.</span>}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Välj listor</CardTitle>
          <CardDescription>Antalet är nya leads med e-post som inte är kontaktade, spärrade eller borttagna.</CardDescription>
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
                      Avsändare {SENDER_LABELS[senderKeyFor(k)]}{pendingBySource[k] ? ` · ${pendingBySource[k]} redan planerade` : ""}
                    </span>
                  </label>
                  <span className="shrink-0 text-sm tabular-nums">{counts[k] === undefined ? "…" : `${n} st`}</span>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm">
              <span className="mb-1 block text-muted-foreground">Sänddag</span>
              <Input type="date" className="w-44" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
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
            Högst {OUTREACH_DAILY_MAX} per dag. Det som inte ryms på sänddagen går vidare till kommande vardagar, upp till två veckor framåt, och listorna turas om.
          </p>
          {preview.length > 1 && <p className="text-sm" data-testid="outreach-preview">Fördelas på {preview.length} dagar: {daysText(preview)}.</p>}
          {picked.size > 0 && willPlan < pickedTotal && (
            <p className="text-sm text-muted-foreground">{pickedTotal - willPlan} leads ryms inte inom två veckor och ligger kvar i listorna till nästa gång du planerar.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base">Planerat och skickat</CardTitle>
          <Button size="sm" variant="outline" onClick={() => void load()}><RefreshCw /> Uppdatera</Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {!queue ? <p className="text-sm text-muted-foreground">Laddar…</p> : days.length === 0 ? (
            <p className="text-sm text-muted-foreground">Inget är planerat. Kryssa i listor ovan för att schemalägga.</p>
          ) : days.map(([d, rows]) => {
            const by = (s: QueueStatus) => rows.filter((r) => r.status === s).length;
            const planned = by("planerad");
            return (
              <div key={d} className="rounded-md border border-border">
                <div className="flex flex-wrap items-center gap-2 px-3 py-2">
                  <button type="button" className="min-w-0 flex-1 text-left text-sm font-medium first-letter:uppercase" aria-expanded={open === d} onClick={() => setOpen(open === d ? null : d)}>
                    {dayLabel(d)} <span className="font-normal text-muted-foreground">· {rows.length} mejl</span>
                  </button>
                  {(Object.keys(QUEUE_STATUS_LABELS) as QueueStatus[]).filter((s) => by(s) > 0).map((s) => (
                    <Badge key={s} className={STATUS_STYLE[s]}>{QUEUE_STATUS_LABELS[s]} {by(s)}</Badge>
                  ))}
                  {planned > 0 && (
                    <Button size="sm" variant="outline" onClick={() => void setStatus({ date: d }, "planerad", { status: "avbruten" }, `${planned} planerade mejl avbröts.`)}>
                      <X /> Avbryt planerade
                    </Button>
                  )}
                </div>
                {open === d && (
                  <ul className="divide-y divide-border border-t border-border text-sm">
                    {rows.map((r) => (
                      <li key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2">
                        <span className="tabular-nums text-muted-foreground">{timeFmt.format(new Date(r.sent_at ?? r.scheduled_at))}</span>
                        <button type="button" className="min-w-0 rounded-sm text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Visa mejlet till ${r.lead_name || r.to_email}`} onClick={() => void openMail(r)}>
                          <span className="block truncate">{r.lead_name || r.to_email}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {isOutreachSource(r.source) ? LEAD_SOURCES[r.source].label : r.source} · {r.to_email}{r.error ? ` · ${r.error}` : ""}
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

      <Dialog open={!!view} onOpenChange={(o) => { if (!o) setView(null); }}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          {view && (
            <>
              <DialogHeader>
                <DialogTitle className="text-left">{view.row.lead_name || view.row.to_email}</DialogTitle>
                <DialogDescription className="text-left">
                  Till {view.row.to_email} · {QUEUE_STATUS_LABELS[view.row.status]} {dayLabel(view.row.send_date)} kl. {timeFmt.format(new Date(view.row.sent_at ?? view.row.scheduled_at))}
                  {view.row.error ? ` · ${view.row.error}` : ""}
                </DialogDescription>
              </DialogHeader>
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
