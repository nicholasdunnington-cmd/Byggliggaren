import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy, ExternalLink, Loader2, Mail, MapPin, Phone, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { DismissLeadButton } from "@/components/admin/DismissLeadButton";
import {
  LEAD_SOURCE_KEYS, LEAD_SOURCES, sourceMatch, followupHtml, followupMailto, followupWithOriginal, isDismissable,
  isLeadFollowupDue, leadSearchFilter, statusLabel, swedishDate, toLeadItem, type LeadItem, type LeadSource,
} from "@/lib/lead-followups";

const db = supabase as any;
const SEARCH_LIMIT = 10;
const daysAgo = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
const followupKey = (item: LeadItem) => `${item.source}:${item.id}`;

async function setFollowup(item: LeadItem, value: string | null) {
  const def = LEAD_SOURCES[item.source];
  if (!def.followupCol) return false;
  const id = def.idCol === "cfar_nr" ? Number(item.id) : item.id;
  const { error } = await db.from(def.table).update({ [def.followupCol]: value }).eq(def.idCol, id);
  if (error) { toast.error(error.message); return false; }
  return true;
}

/** Gemensam företagssök. Redan schemalagda uppföljningar kan inte även skickas för hand härifrån. */
export function LeadSearch({ onSent, scheduledFollowups }: { onSent: () => void; scheduledFollowups: Set<string> }) {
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
        for (const [col, value] of Object.entries(sourceMatch(k))) query = query.eq(col, value);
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
      {busy && <p className="flex items-center gap-1 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Söker…</p>}
      {!busy && hits && (total === 0 ? <p className="text-sm text-muted-foreground">Inga träffar i någon lista.</p> : (
        <p className="text-sm text-muted-foreground">{total} träffar i {hits.length} {hits.length === 1 ? "lista" : "listor"}</p>
      ))}
      {hits?.map((h) => (
        <div key={h.source} className="space-y-2">
          <div className="flex items-center justify-between gap-2 pt-2">
            <h3 className="text-sm font-semibold">{LEAD_SOURCES[h.source].label}</h3>
            <Link to={LEAD_SOURCES[h.source].path} className="flex items-center gap-1 text-xs text-muted-foreground underline">Öppna listan <ExternalLink className="h-3 w-3" /></Link>
          </div>
          {h.items.map((i) => (
            <LeadCard
              key={i.id}
              item={i}
              scheduled={scheduledFollowups.has(followupKey(i))}
              onSent={onSent}
              onUndo={onSent}
              onListChange={() => { setTick((t) => t + 1); onSent(); }}
            />
          ))}
          {h.items.length >= SEARCH_LIMIT && <p className="text-xs text-muted-foreground">Visar de första {SEARCH_LIMIT}. Skriv mer för att smalna av.</p>}
        </div>
      ))}
    </div>
  );
}

function LeadCard({ item, scheduled, onSent, onUndo, onListChange }: {
  item: LeadItem; scheduled: boolean; onSent: (i: LeadItem) => void; onUndo: (i: LeadItem) => void; onListChange: () => void;
}) {
  const def = LEAD_SOURCES[item.source];
  const due = isLeadFollowupDue(item);
  const m = due && !scheduled ? followupWithOriginal(item) : null;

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
      <CardContent className="space-y-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{item.name}</span>
          <Badge variant="secondary">{def.label}</Badge>
          {item.status && <Badge variant="outline">{statusLabel(item.status)}</Badge>}
          {scheduled && <Badge>Uppföljning finns i utskickslistan</Badge>}
          {due && !scheduled && <Badge>Uppföljning väntar</Badge>}
          {isDismissable(item.source) && <DismissLeadButton source={item.source} id={item.id} name={item.name} onChange={onListChange} />}
        </div>
        <div className="space-y-0.5 text-sm text-muted-foreground">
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
              <Link to={def.path} className="text-xs text-muted-foreground underline">Öppna listan</Link>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
