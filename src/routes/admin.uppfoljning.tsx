import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { checkOutreachReplies } from "@/lib/outreach.functions";
import { DismissLeadButton } from "@/components/admin/DismissLeadButton";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, ExternalLink, Loader2, Mail, MapPin, Phone, RefreshCw, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import {
  FOLLOWUP_SOURCE_KEYS, LEAD_FOLLOWUP_DAYS, LEAD_SOURCE_KEYS, LEAD_SOURCES, followupCutoff, followupHtml, followupMailto,
  followupWithOriginal, isLeadFollowupDue, leadSearchFilter, statusLabel, swedishDate, toLeadItem, type LeadItem, type LeadSource,
  isDismissable,
} from "@/lib/lead-followups";

export const Route = createFileRoute("/admin/uppfoljning")({
  head: () => ({ meta: [{ title: "Leadsök & uppföljning – Admin" }, { name: "robots", content: "noindex" }] }),
  component: FollowupPage,
});

const db = supabase as any;
const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";
const SEARCH_LIMIT = 10;
const daysAgo = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

async function setFollowup(item: LeadItem, value: string | null) {
  const def = LEAD_SOURCES[item.source];
  if (!def.followupCol) return false;
  const id = def.idCol === "cfar_nr" ? Number(item.id) : item.id;
  const { error } = await db.from(def.table).update({ [def.followupCol]: value }).eq(def.idCol, id);
  if (error) { toast.error(error.message); return false; }
  return true;
}

function FollowupPage() {
  const [due, setDue] = useState<LeadItem[] | null>(null);
  const [source, setSource] = useState<LeadSource | "alla">("alla");
  const [loading, setLoading] = useState(false);

  const loadDue = useCallback(async () => {
    setLoading(true);
    const cutoff = followupCutoff();
    const lists = await Promise.all(FOLLOWUP_SOURCE_KEYS.map(async (k) => {
      const d = LEAD_SOURCES[k];
      let q = db.from(d.table).select(d.select).eq("status", "kontaktad").lte(d.contactedCol, cutoff).is(d.followupCol, null).not("email", "is", null).is("dismissed_at", null);
      for (const c of d.blockCols) q = q.eq(c, false);
      if ("stage" in d && d.stage) q = q.eq("stage", d.stage);
      const { data, error } = await q.order(d.contactedCol, { ascending: true }).limit(300);
      if (error) { toast.error(`${d.label}: ${error.message}`); return []; }
      return (data ?? []).map((r: any) => toLeadItem(k, r)).filter((i: LeadItem) => isLeadFollowupDue(i));
    }));
    setDue(lists.flat().sort((a, b) => (a.contactedAt ?? "").localeCompare(b.contactedAt ?? "")));
    setLoading(false);
  }, []);
  // Nya svar läses innan listan visas, så att den som tackat nej aldrig ligger kvar för uppföljning.
  const checkReplies = useServerFn(checkOutreachReplies);
  const [inbox, setInbox] = useState<{ state: "checking" | "done" | "off" | "error"; found: number; error?: string }>({ state: "checking", found: 0 });
  const [optouts, setOptouts] = useState<{ email: string; received_at: string | null; created_at: string; matched: string; leads_updated: number }[]>([]);
  const refresh = useCallback(async () => {
    setInbox((p) => ({ ...p, state: "checking" }));
    try {
      const r = await checkReplies();
      setInbox(!r.configured ? { state: "off", found: 0 } : r.ok ? { state: "done", found: r.declined.length } : { state: "error", found: r.declined.length, error: r.error ?? "" });
    } catch (e) { setInbox({ state: "error", found: 0, error: e instanceof Error ? e.message : "" }); }
    const { data } = await db.from("outreach_optouts").select("email,received_at,created_at,matched,leads_updated").order("created_at", { ascending: false }).limit(20);
    setOptouts(data ?? []);
    await loadDue();
  }, [checkReplies, loadDue]);
  useEffect(() => { void refresh(); }, [refresh]);

  const counts = useMemo(() => {
    const c: Partial<Record<LeadSource, number>> = {};
    for (const i of due ?? []) c[i.source] = (c[i.source] ?? 0) + 1;
    return c;
  }, [due]);
  const shown = (due ?? []).filter((i) => source === "alla" || i.source === source);

  const onSent = (item: LeadItem) => setDue((p) => p?.filter((x) => !(x.source === item.source && x.id === item.id)) ?? null);
  const onUndo = (item: LeadItem) => setDue((p) => (p ? [...p, item].sort((a, b) => (a.contactedAt ?? "").localeCompare(b.contactedAt ?? "")) : p));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Leadsök &amp; uppföljning</CardTitle>
          <CardDescription>
            Alla leadslistor på ett ställe. Den som fått ett första mejl dyker upp för uppföljning efter {LEAD_FOLLOWUP_DAYS} dagar, med ett färdigt mejl där ursprungsmejlet ligger längst ner. Spärrade, registrerade och de som tackat nej visas inte.
          </CardDescription>
        </CardHeader>
      </Card>
      <Tabs defaultValue="uppfoljning">
        <TabsList>
          <TabsTrigger value="uppfoljning">Uppföljning{due ? ` (${due.length})` : ""}</TabsTrigger>
          <TabsTrigger value="sok">Sök företag</TabsTrigger>
        </TabsList>

        <TabsContent value="uppfoljning" className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select className={sel} value={source} onChange={(e) => setSource(e.target.value as LeadSource | "alla")} aria-label="Lista">
              <option value="alla">Alla listor ({due?.length ?? 0})</option>
              {FOLLOWUP_SOURCE_KEYS.map((k) => <option key={k} value={k}>{LEAD_SOURCES[k].label} ({counts[k] ?? 0})</option>)}
            </select>
            <Button size="sm" variant="outline" onClick={() => void refresh()} disabled={loading || inbox.state === "checking"}>
              {loading || inbox.state === "checking" ? <Loader2 className="animate-spin" /> : <RefreshCw />} Uppdatera
            </Button>
          </div>
          <p className="text-xs text-muted-foreground" data-testid="inbox-status">
            {inbox.state === "checking" ? "Läser nya svar i inkorgen…"
              : inbox.state === "off" ? "Inget e-postkonto är inlagt, så svar läses inte av automatiskt."
              : inbox.state === "error" ? `Inkorgen kunde inte läsas just nu${inbox.error ? ` (${inbox.error})` : ""}. Kontrollera själv om någon nedan har svarat nej tack.`
              : inbox.found > 0 ? `Inkorgen är läst: ${inbox.found} ${inbox.found === 1 ? "nytt nej tack-svar" : "nya nej tack-svar"} har strukits ur listorna.`
              : "Inkorgen är läst: inga nya nej tack-svar."}
          </p>
          {optouts.length > 0 && (
            <details className="rounded-md border border-border px-3 py-2 text-sm">
              <summary className="cursor-pointer font-medium">Har svarat nej tack ({optouts.length})</summary>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {optouts.map((o) => (
                  <li key={o.email} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <span className="min-w-0 truncate"><span className="text-foreground">{o.email}</span> · ”{o.matched}”{o.leads_updated === 0 ? " · fanns inte i någon lista" : ""}</span>
                    <span className="shrink-0">{swedishDate(o.received_at ?? o.created_at)}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {!due ? <p className="text-sm text-muted-foreground">Laddar…</p> : shown.length === 0 ? (
            <p className="text-sm text-muted-foreground">Ingen att följa upp just nu. Nya dyker upp {LEAD_FOLLOWUP_DAYS} dagar efter första mejlet.</p>
          ) : shown.map((i) => <LeadCard key={`${i.source}-${i.id}`} item={i} showMail onSent={onSent} onUndo={onUndo} onListChange={() => void loadDue()} />)}
        </TabsContent>

        <TabsContent value="sok">
          <LeadSearch onSent={() => void loadDue()} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LeadSearch({ onSent }: { onSent: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ source: LeadSource; items: LeadItem[] }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (q.trim().length < 2) { setHits(null); return; }
      setBusy(true);
      const res = await Promise.all(LEAD_SOURCE_KEYS.map(async (k) => {
        const d = LEAD_SOURCES[k];
        const filter = leadSearchFilter(k, q);
        if (!filter) return { source: k, items: [] as LeadItem[] };
        let query = db.from(d.table).select(d.select).or(filter);
        if ("stage" in d && d.stage) query = query.eq("stage", d.stage);
        if (isDismissable(k)) query = query.is("dismissed_at", null);
        const { data, error } = await query.limit(SEARCH_LIMIT);
        if (error) { console.error(d.table, error); return { source: k, items: [] as LeadItem[] }; }
        return { source: k, items: (data ?? []).map((r: any) => toLeadItem(k, r)) };
      }));
      setHits(res.filter((r) => r.items.length));
      setBusy(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q, tick]);

  const total = hits?.reduce((n, h) => n + h.items.length, 0) ?? 0;
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input className="pl-8" autoFocus placeholder="Sök företagsnamn, e-post, ort eller org.nr i alla listor" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {busy && <p className="text-sm text-muted-foreground flex items-center gap-1"><Loader2 className="h-4 w-4 animate-spin" /> Söker…</p>}
      {!busy && hits && (total === 0 ? <p className="text-sm text-muted-foreground">Inga träffar i någon lista.</p> : (
        <p className="text-sm text-muted-foreground">{total} träffar i {hits.length} {hits.length === 1 ? "lista" : "listor"}</p>
      ))}
      {hits?.map((h) => (
        <div key={h.source} className="space-y-2">
          <div className="flex items-center justify-between gap-2 pt-2">
            <h3 className="text-sm font-semibold">{LEAD_SOURCES[h.source].label}</h3>
            <Link to={LEAD_SOURCES[h.source].path} className="text-xs underline text-muted-foreground flex items-center gap-1">Öppna listan <ExternalLink className="h-3 w-3" /></Link>
          </div>
          {h.items.map((i) => <LeadCard key={i.id} item={i} showMail={isLeadFollowupDue(i)} onSent={onSent} onUndo={onSent} onListChange={() => { setTick((t) => t + 1); onSent(); }} />)}
          {h.items.length >= SEARCH_LIMIT && <p className="text-xs text-muted-foreground">Visar de första {SEARCH_LIMIT}. Skriv mer för att smalna av.</p>}
        </div>
      ))}
    </div>
  );
}

function LeadCard({ item, showMail, onSent, onUndo, onListChange }: { item: LeadItem; showMail: boolean; onSent: (i: LeadItem) => void; onUndo: (i: LeadItem) => void; onListChange: () => void }) {
  const def = LEAD_SOURCES[item.source];
  const due = isLeadFollowupDue(item);
  const m = showMail ? followupWithOriginal(item) : null;

  async function markSent() {
    const now = new Date().toISOString();
    if (!(await setFollowup(item, now))) return;
    onSent(item);
    toast.success(`Uppföljning markerad som skickad till ${item.name}.`, {
      action: { label: "Ångra", onClick: () => void setFollowup(item, null).then((ok) => ok && onUndo(item)) },
    });
  }
  async function copy() {
    if (!m) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/plain": new Blob([m.body], { type: "text/plain" }),
        "text/html": new Blob([followupHtml(item)], { type: "text/html" }),
      })]);
    } catch { await navigator.clipboard.writeText(m.body); }
    toast.info(`Kopierat. Ämne: ${m.subject}`);
    void markSent();
  }

  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{item.name}</span>
          <Badge variant="secondary">{def.label}</Badge>
          {item.status && <Badge variant="outline">{statusLabel(item.status)}</Badge>}
          {due && <Badge>Uppföljning väntar</Badge>}
          {isDismissable(item.source) && <DismissLeadButton source={item.source} id={item.id} name={item.name} onChange={onListChange} />}
        </div>
        <div className="text-sm text-muted-foreground space-y-0.5">
          {(item.company || item.orgLabel) && <div>{[item.company, item.orgLabel].filter(Boolean).join(" · ")}</div>}
          {item.city && <div className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{item.city}</div>}
          <div className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{item.email ?? "E-post saknas"}</div>
          {item.phone && <a className="flex items-center gap-1 underline" href={`tel:${item.phone}`}><Phone className="h-3.5 w-3.5" />{item.phone}</a>}
          <div className="text-xs">
            {item.contactedAt ? `Första mejlet ${swedishDate(item.contactedAt)} (${daysAgo(item.contactedAt)} dagar sedan)` : "Inte mejlad än"}
            {item.followupAt && ` · Uppföljning ${swedishDate(item.followupAt)}`}
          </div>
        </div>
        {m && (
          <>
            <details className="rounded-md border bg-muted/40 p-2 text-sm">
              <summary className="cursor-pointer select-none">Visa mejlet · {m.subject}</summary>
              <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-xs text-foreground">{m.body}</pre>
            </details>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button asChild size="sm" onClick={() => void markSent()}><a href={followupMailto(item)}><Mail /> Öppna uppföljning</a></Button>
              <Button size="sm" variant="outline" onClick={() => void copy()}><Copy /> Kopiera uppföljning</Button>
              <Link to={def.path} className="text-xs underline text-muted-foreground">Öppna listan</Link>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
