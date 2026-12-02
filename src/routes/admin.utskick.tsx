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
import { supabase } from "@/integrations/supabase/client";
import { LEAD_SOURCES } from "@/lib/lead-followups";
import {
  OUTREACH_DAILY_DEFAULT, OUTREACH_DAILY_MAX, OUTREACH_END_HOUR, OUTREACH_SOURCE_KEYS, OUTREACH_START_HOUR, QUEUE_STATUS_LABELS, SENDER_LABELS,
  addDays, applyFirstMailFilter, clampDailyMax, isOutreachSource, nextSendDate, senderKeyFor, stockholmDate,
  type OutreachSource, type QueueStatus, type SenderKey,
} from "@/lib/outreach-schedule";
import { getOutreachSenders, planOutreach, sendOutreachTestMail } from "@/lib/outreach.functions";

export const Route = createFileRoute("/admin/utskick")({
  head: () => ({ meta: [{ title: "Schemalagda utskick – Admin" }, { name: "robots", content: "noindex" }] }),
  component: OutreachPage,
});

const db = supabase as any;
type QueueRow = {
  id: string; source: string; lead_name: string; to_email: string; send_date: string; scheduled_at: string;
  status: QueueStatus; error: string | null; sent_at: string | null;
};
type Senders = Record<SenderKey, string | null>;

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

  const today = stockholmDate();
  const load = useCallback(async () => {
    const [q] = await Promise.all([
      db.from("outreach_queue").select("id,source,lead_name,to_email,send_date,scheduled_at,status,error,sent_at")
        .gte("send_date", addDays(stockholmDate(), -7)).order("scheduled_at", { ascending: true }).limit(2000),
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
  const willPlan = Math.min(pickedTotal, clampDailyMax(max));

  async function onPlan() {
    setBusy("plan");
    try {
      const res = await plan({ data: { sources: [...picked], date, max: clampDailyMax(max) } });
      if (!res.ok) toast.error(res.error);
      else if (res.planned === 0) toast.info("Inga nya leads att planera i de valda listorna.");
      else { toast.success(`${res.planned} mejl planerade ${dayLabel(res.date)} kl. ${hours}.`); setPicked(new Set()); setOpen(res.date); }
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
            Kryssa i de listor som ska få sitt första mejl. Mejlen går ut från ditt eget e-postkonto, jämnt utspridda kl. {hours} den valda dagen, och svaren kommer till din vanliga inkorg.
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
              <span className="mb-1 block text-muted-foreground">Högst antal mejl den dagen</span>
              <Input type="number" inputMode="numeric" className="w-28" min={1} max={OUTREACH_DAILY_MAX} value={max} onChange={(e) => setMax(e.target.value)} />
            </label>
            <Button disabled={!picked.size || busy === "plan" || willPlan === 0} onClick={() => void onPlan()}>
              {busy === "plan" ? <Loader2 className="animate-spin" /> : <CalendarClock />} Planera {willPlan || ""} mejl
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            När fler leads finns än dagens tak turas listorna om, och resten ligger kvar till nästa gång du planerar. Högst {OUTREACH_DAILY_MAX} per dag.
          </p>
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
                        <span className="min-w-0">
                          <span className="block truncate">{r.lead_name || r.to_email}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {isOutreachSource(r.source) ? LEAD_SOURCES[r.source].label : r.source} · {r.to_email}{r.error ? ` · ${r.error}` : ""}
                          </span>
                        </span>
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
    </div>
  );
}
