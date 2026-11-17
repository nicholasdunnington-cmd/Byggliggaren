import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, Loader2, Mail, Phone, Plus, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { mailHtml, mailtoHref } from "@/lib/scb-restaurants";
import { PM_ROLES, PM_SOURCES, pmPartnerEmail, type PmRole, type PmSource } from "@/lib/pm-leads";
import { syncPmLeadsNow } from "@/lib/pm-leads.functions";

export const Route = createFileRoute("/admin/projektledare")({
  head: () => ({ meta: [{ title: "KA & projektledare – Admin" }, { name: "robots", content: "noindex" }] }),
  component: PmPage,
});

type Row = { id: string; name: string; company_name: string | null; email: string | null; phone: string | null; city: string | null; role: string; source: string; status: string; contacted_at: string | null };
const STATUSES = { ny: "Ny", kontaktad: "Kontaktad", intresserad: "Intresserad", registrerad: "Registrerad", nej_tack: "Nej tack" } as const;
const empty = { name: "", company_name: "", email: "", phone: "", city: "", role: "ka" as PmRole, source: "rise" as PmSource };
const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";

function PmPage() {
  const sync = useServerFn(syncPmLeadsNow);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [form, setForm] = useState(empty);
  const [running, setRunning] = useState(false);
  const [filter, setFilter] = useState("alla");

  const load = useCallback(async () => {
    const { data, error } = await (supabase as any).from("pm_leads").select("*").order("created_at", { ascending: false }).limit(1000);
    if (error) return toast.error(error.message);
    setRows(data ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Ange namn");
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === "string" && v.trim() ? v.trim() : null]));
    const { error } = await (supabase as any).from("pm_leads").insert(clean);
    if (error) return toast.error(error.message);
    setForm({ ...empty, role: form.role, source: form.source });
    toast.success("Kontakten är tillagd");
    void load();
  }

  async function runSync() {
    setRunning(true);
    try { const r = await sync(); toast.success(`${r.added} nya byggkonsulter med e-post hämtade från SCB.`); await load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Hämtningen misslyckades"); }
    finally { setRunning(false); }
  }

  async function update(r: Row, patch: Partial<Row>) {
    const { error } = await (supabase as any).from("pm_leads").update(patch).eq("id", r.id);
    if (error) return toast.error(error.message);
    setRows((p) => p?.map((x) => (x.id === r.id ? { ...x, ...patch } : x)) ?? null);
  }
  const markMailed = (r: Row) => { if (r.status === "ny") void update(r, { status: "kontaktad", contacted_at: new Date().toISOString() }); };

  async function copyMail(r: Row) {
    const m = pmPartnerEmail(r);
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/plain": new Blob([m.body], { type: "text/plain" }),
        "text/html": new Blob([mailHtml(m.body)], { type: "text/html" }),
      })]);
    } catch { await navigator.clipboard.writeText(m.body); }
    toast.success(`Mejlet är kopierat. Ämne: ${m.subject}`);
  }

  const shown = rows?.filter((r) => filter === "alla" || r.status === filter) ?? null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>KA, byggledare & projektledare</CardTitle>
          <CardDescription>
            Personer som driver många byggen åt BRF:er och fastighetsägare. Lägg till kontakter från RISE:s och Kiwas register över certifierade kontrollansvariga eller SBR:s medlemsförteckning, eller hämta nya byggkonsultbolag med e-post från SCB.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={add} className="grid gap-2 sm:grid-cols-3">
            <Input placeholder="Namn *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="Företag" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} />
            <Input placeholder="E-post" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input placeholder="Telefon" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input placeholder="Ort" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <div className="flex gap-2">
              <select className={sel} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as PmRole })} aria-label="Roll">
                {Object.entries(PM_ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select className={sel} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as PmSource })} aria-label="Källa">
                {Object.entries(PM_SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <Button type="submit" className="sm:col-span-3 sm:w-fit"><Plus /> Lägg till kontakt</Button>
          </form>
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <Button variant="outline" onClick={runSync} disabled={running}>
              {running ? <Loader2 className="animate-spin" /> : <RefreshCw />} Hämta byggkonsulter från SCB
            </Button>
            <select className={sel} value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter">
              <option value="alla">Alla</option>
              {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            {running && <span className="text-xs text-muted-foreground">Tar någon minut på grund av SCB:s anropsgräns.</span>}
          </div>
        </CardContent>
      </Card>

      {!shown ? <p className="text-sm text-muted-foreground">Laddar…</p> : shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">Inga kontakter ännu.</p>
      ) : shown.map((r) => {
        const m = pmPartnerEmail(r);
        return (
          <Card key={r.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{r.name}</span>
                <Badge variant="secondary">{PM_ROLES[r.role as PmRole] ?? r.role}</Badge>
                <Badge variant="outline">{PM_SOURCES[r.source as PmSource] ?? r.source}</Badge>
              </div>
              <div className="text-sm text-muted-foreground space-y-0.5">
                {(r.company_name || r.city) && <div>{[r.company_name, r.city].filter(Boolean).join(" · ")}</div>}
                {r.phone && <a className="flex items-center gap-1 underline" href={`tel:${r.phone}`}><Phone className="h-3.5 w-3.5" />{r.phone}</a>}
                <div className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{r.email ?? "E-post saknas"}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button asChild size="sm" onClick={() => markMailed(r)}><a href={mailtoHref(r.email, m)}><Mail /> Öppna mejl</a></Button>
                <Button size="sm" variant="outline" onClick={() => { void copyMail(r); markMailed(r); }}><Copy /> Kopiera mejl</Button>
                <select className="h-8 rounded-md border border-input bg-background px-2 text-sm" value={r.status} onChange={(e) => void update(r, { status: e.target.value })} aria-label="Status">
                  {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
