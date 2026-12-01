import { createFileRoute } from "@tanstack/react-router";
import { DismissLeadButton } from "@/components/admin/DismissLeadButton";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, ExternalLink, Loader2, Mail, MapPin, RefreshCw, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { orgNrLabel, mailHtml, mailtoHref } from "@/lib/scb-restaurants";
import { formatSek, TENDER_PAGE_SIZE, tenderEmail, tenderStartUrl } from "@/lib/tender-awards";
import { runTenderSync } from "@/lib/tender-awards.functions";

export const Route = createFileRoute("/admin/upphandlingar")({
  head: () => ({ meta: [{ title: "Tilldelade upphandlingar – Admin" }, { name: "robots", content: "noindex" }] }),
  component: TenderPage,
});

type Row = {
  id: string; title: string; buyer: string | null; city: string | null; value_sek: number | null; published_on: string | null;
  name: string; org_nr: string | null; email: string | null; status: string; contacted_at: string | null; notice_url: string | null;
  invite_token: string | null; invite_opened_at: string | null;
};
const STATUSES = { ny: "Ny", kontaktad: "Kontaktad", intresserad: "Intresserad", registrerad: "Registrerad", nej_tack: "Nej tack" } as const;
const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";

function TenderPage() {
  const syncFn = useServerFn(runTenderSync);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("alla");
  const [email, setEmail] = useState("med");
  const [days, setDays] = useState(60);
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async (p: number) => {
    let qq = (supabase as any).from("tender_awards").select("*", { count: "exact" }).is("dismissed_at", null);
    const term = q.trim().replace(/[%,()]/g, " ");
    if (term) qq = qq.or(`name.ilike.%${term}%,title.ilike.%${term}%,buyer.ilike.%${term}%,city.ilike.%${term}%`);
    if (status !== "alla") qq = qq.eq("status", status);
    if (email === "med") qq = qq.not("email", "is", null);
    if (email === "utan") qq = qq.is("email", null);
    const { data, error, count } = await qq.order("published_on", { ascending: false }).order("created_at", { ascending: false })
      .range(p * TENDER_PAGE_SIZE, p * TENDER_PAGE_SIZE + TENDER_PAGE_SIZE - 1);
    if (error) return toast.error(error.message);
    setRows(data ?? []); setTotal(count ?? 0); setPage(p);
  }, [q, status, email]);
  useEffect(() => { const t = setTimeout(() => void load(0), 250); return () => clearTimeout(t); }, [load]);

  async function sync() {
    setSyncing(true);
    try {
      const r = await syncFn({ data: { days } });
      toast.success(`${r.notices} tilldelningar lästa, ${r.skipped} bortsorterade (varav ${r.notBuild} konsultuppdrag eller inte bygg), ${r.added} nya vinnare${r.removed ? `, ${r.removed} tidigare rader borttagna` : ""}.`);
      await load(0);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Hämtningen misslyckades"); }
    finally { setSyncing(false); }
  }

  async function update(r: Row, patch: Partial<Row>) {
    const { error } = await (supabase as any).from("tender_awards").update(patch).eq("id", r.id);
    if (error) return toast.error(error.message);
    setRows((p) => p?.map((x) => (x.id === r.id ? { ...x, ...patch } : x)) ?? null);
  }
  const markMailed = (r: Row) => { if (r.status === "ny") void update(r, { status: "kontaktad", contacted_at: new Date().toISOString() }); };
  async function copyMail(r: Row) {
    const m = tenderEmail(r);
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/plain": new Blob([m.body], { type: "text/plain" }),
        "text/html": new Blob([mailHtml(m.body)], { type: "text/html" }),
      })]);
    } catch { await navigator.clipboard.writeText(m.body); }
    toast.success(`Mejlet är kopierat. Ämne: ${m.subject}`);
  }
  const pages = Math.max(1, Math.ceil(total / TENDER_PAGE_SIZE));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Tilldelade upphandlingar</CardTitle>
          <CardDescription>
            Vinnande entreprenörer i offentliga byggupphandlingar (EU:s TED-databas). Hämtas automatiskt varje morgon. Bara byggentreprenader tas med: konsultuppdrag, varor och tjänster, kontrakt över 15 Mkr och upphandlingar som kräver ID06 sorteras bort. Varje mejl har en personlig startlänk där projektet är förberett.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <select className={sel} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period">
            <option value={14}>Senaste 2 veckorna</option><option value={60}>Senaste 2 månaderna</option><option value={180}>Senaste halvåret</option>
          </select>
          <Button onClick={sync} disabled={syncing}>{syncing ? <Loader2 className="animate-spin" /> : <RefreshCw />} Hämta nu</Button>
          <p className="w-full text-xs text-muted-foreground">Mejla gärna 5–10 dagar efter tilldelningen, när avtalsspärren löper ut och byggstarten planeras. Upphandlingar under EU:s tröskelvärde finns inte i TED.</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <div className="relative min-w-48 flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Sök företag, projekt, beställare eller ort" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className={sel} value={email} onChange={(e) => setEmail(e.target.value)} aria-label="E-post">
            <option value="alla">Med och utan e-post</option><option value="med">Med e-post</option><option value="utan">Utan e-post</option>
          </select>
          <select className={sel} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="alla">Alla statusar</option>
            {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">{total} träffar</p>
      {!rows ? <p className="text-sm text-muted-foreground">Laddar…</p> : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Inga tilldelningar än. Tryck på Hämta nu.</p>
      ) : rows.map((r) => {
        const m = tenderEmail(r);
        return (
          <Card key={r.id}>
            <CardContent className="space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{r.name}</span>
                <Badge variant="secondary">{formatSek(r.value_sek)}</Badge>
                {r.published_on && <Badge variant="outline">Tilldelad {r.published_on}</Badge>}
                {r.invite_opened_at && <Badge>Startlänk öppnad</Badge>}
              </div>
              <div className="space-y-0.5 text-sm text-muted-foreground">
                <div className="text-foreground">{r.title}</div>
                <div>{[r.buyer, r.org_nr && orgNrLabel(r.org_nr)].filter(Boolean).join(" · ")}</div>
                {r.city && <div className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{r.city}</div>}
                <div className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{r.email ?? "E-post saknas"}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button asChild size="sm" onClick={() => markMailed(r)}><a href={mailtoHref(r.email, m)}><Mail /> Öppna mejl</a></Button>
                <Button size="sm" variant="outline" onClick={() => { void copyMail(r); markMailed(r); }}><Copy /> Kopiera mejl</Button>
                <Button size="sm" variant="ghost" onClick={() => { void navigator.clipboard.writeText(tenderStartUrl(r.invite_token)); toast.success("Startlänken är kopierad"); }}><Copy /> Startlänk</Button>
                {r.notice_url && <Button asChild size="sm" variant="ghost"><a href={r.notice_url} target="_blank" rel="noreferrer"><ExternalLink /> Annonsen</a></Button>}
                <select className="h-8 rounded-md border border-input bg-background px-2 text-sm" value={r.status} onChange={(e) => void update(r, { status: e.target.value })} aria-label="Status">
                  {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <DismissLeadButton source="upphandling" id={r.id} name={r.name} onChange={() => void load(page)} />
              </div>
            </CardContent>
          </Card>
        );
      })}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button size="sm" variant="outline" disabled={page === 0} onClick={() => void load(page - 1)}>Föregående</Button>
          <span className="text-sm text-muted-foreground">Sida {page + 1} av {pages}</span>
          <Button size="sm" variant="outline" disabled={page + 1 >= pages} onClick={() => void load(page + 1)}>Nästa</Button>
        </div>
      )}
    </div>
  );
}
