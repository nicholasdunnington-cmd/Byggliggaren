import { createFileRoute } from "@tanstack/react-router";
import { DismissLeadButton } from "@/components/admin/DismissLeadButton";
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, Database, Loader2, Mail, MapPin, Phone, Plus, Search, Square } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { orgNrLabel, mailHtml, mailtoHref } from "@/lib/scb-restaurants";
import {
  EMPLOYEE_CLASSES, LAN_NAMES, PM_PAGE_SIZE, PM_ROLES, PM_SCB_CODES, PM_SOURCES, pmPartnerEmail,
  type PmRole, type PmScbCode, type PmSource,
} from "@/lib/pm-leads";
import { enrichPmLeads, importPmRegister } from "@/lib/pm-leads.functions";

export const Route = createFileRoute("/admin/projektledare")({
  head: () => ({ meta: [{ title: "KA & projektledare – Admin" }, { name: "robots", content: "noindex" }] }),
  component: PmPage,
});

type Row = {
  id: string; name: string; company_name: string | null; org_nr: string | null; email: string | null; phone: string | null;
  city: string | null; street: string | null; lan: string | null; sni: string | null; employees_class: number | null;
  role: string; source: string; status: string; contacted_at: string | null; enriched_at: string | null; cfar_nr: number | null;
};
const STATUSES = { ny: "Ny", kontaktad: "Kontaktad", intresserad: "Intresserad", registrerad: "Registrerad", nej_tack: "Nej tack" } as const;
const empty = { name: "", company_name: "", email: "", phone: "", city: "", role: "ka" as PmRole, source: "rise" as PmSource };
const sel = "h-9 rounded-md border border-input bg-background px-2 text-sm";
type Filters = { q: string; status: string; email: string; lan: string; sni: string; size: string };
const noFilters: Filters = { q: "", status: "alla", email: "alla", lan: "alla", sni: "alla", size: "alla" };

function PmPage() {
  const importFn = useServerFn(importPmRegister);
  const enrichFn = useServerFn(enrichPmLeads);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [stats, setStats] = useState({ all: 0, withEmail: 0, pending: 0 });
  const [form, setForm] = useState(empty);
  const [f, setF] = useState<Filters>(noFilters);
  const [codes, setCodes] = useState<PmScbCode[]>(["71121"]);
  const [importing, setImporting] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const stopRef = useRef(false);

  const loadStats = useCallback(async () => {
    const db = supabase as any;
    const c = (q: any) => q.then((r: any) => r.count ?? 0);
    const [all, withEmail, pending] = await Promise.all([
      c(db.from("pm_leads").select("id", { count: "exact", head: true }).is("dismissed_at", null)),
      c(db.from("pm_leads").select("id", { count: "exact", head: true }).is("dismissed_at", null).not("email", "is", null)),
      c(db.from("pm_leads").select("id", { count: "exact", head: true }).is("dismissed_at", null).is("enriched_at", null).not("cfar_nr", "is", null)),
    ]);
    setStats({ all, withEmail, pending });
  }, []);

  const load = useCallback(async (p: number, filters: Filters) => {
    let q = (supabase as any).from("pm_leads").select("*", { count: "exact" }).is("dismissed_at", null);
    const term = filters.q.trim().replace(/[%,()]/g, " ");
    if (term) q = q.or(`name.ilike.%${term}%,company_name.ilike.%${term}%,city.ilike.%${term}%,email.ilike.%${term}%`);
    if (filters.status !== "alla") q = q.eq("status", filters.status);
    if (filters.email === "med") q = q.not("email", "is", null);
    if (filters.email === "utan") q = q.is("email", null);
    if (filters.lan !== "alla") q = q.eq("lan", filters.lan);
    if (filters.sni !== "alla") q = q.eq("sni", filters.sni);
    if (filters.size !== "alla") q = q.gte("employees_class", Number(filters.size));
    const { data, error, count } = await q
      .order("employees_class", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false })
      .range(p * PM_PAGE_SIZE, p * PM_PAGE_SIZE + PM_PAGE_SIZE - 1);
    if (error) return toast.error(error.message);
    setRows(data ?? []); setTotal(count ?? 0); setPage(p);
  }, []);

  useEffect(() => { void loadStats(); }, [loadStats]);
  useEffect(() => { const t = setTimeout(() => void load(0, f), 250); return () => clearTimeout(t); }, [f, load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Ange namn");
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === "string" && v.trim() ? v.trim() : null]));
    const { error } = await (supabase as any).from("pm_leads").insert({ ...clean, enriched_at: new Date().toISOString() });
    if (error) return toast.error(error.message);
    setForm({ ...empty, role: form.role, source: form.source });
    toast.success("Kontakten är tillagd");
    void load(0, f); void loadStats();
  }

  async function runImport() {
    setImporting(true);
    try {
      const r = await importFn({ data: { codes } });
      toast.success(`${r.total} ställen hos bolag med max 100 anställda, ${r.added} nya tillagda${r.removed ? `, ${r.removed} för stora borttagna` : ""}.`);
      await Promise.all([load(0, f), loadStats()]);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Hämtningen misslyckades"); }
    finally { setImporting(false); }
  }

  async function runEnrich() {
    stopRef.current = false; setEnriching(true);
    try {
      while (!stopRef.current) {
        const r = await enrichFn();
        setStats((s) => ({ ...s, pending: r.remaining, withEmail: s.withEmail + r.withEmail }));
        if (!r.enriched || !r.remaining) break;
      }
      toast.success("Kontaktuppgifterna är uppdaterade.");
      await load(page, f);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Kunde inte hämta kontaktuppgifter"); }
    finally { setEnriching(false); void loadStats(); }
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

  const pages = Math.max(1, Math.ceil(total / PM_PAGE_SIZE));
  const minutes = Math.ceil((stats.pending * 0.35) / 60);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>KA, byggledare & projektledare</CardTitle>
          <CardDescription>
            SCB:s register över byggkonsulter och förvaltare med max 100 anställda, plus egna kontakter från RISE, Kiwa, Boverket och SBR. Ställen med reklamspärr tas aldrig med.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md border p-2"><div className="text-xl font-semibold">{stats.all}</div><div className="text-xs text-muted-foreground">Totalt</div></div>
            <div className="rounded-md border p-2"><div className="text-xl font-semibold">{stats.withEmail}</div><div className="text-xs text-muted-foreground">Med e-post</div></div>
            <div className="rounded-md border p-2"><div className="text-xl font-semibold">{stats.pending}</div><div className="text-xs text-muted-foreground">Kontakt ej hämtad</div></div>
          </div>

          <div className="space-y-2 rounded-md border p-3">
            <div className="text-sm font-medium">1. Hämta hela listan från SCB</div>
            <div className="flex flex-wrap gap-3">
              {(Object.entries(PM_SCB_CODES) as [PmScbCode, string][]).map(([k, v]) => (
                <label key={k} className="flex items-center gap-1.5 text-sm">
                  <input type="checkbox" checked={codes.includes(k)} onChange={(e) => setCodes((c) => e.target.checked ? [...c, k] : c.filter((x) => x !== k))} />
                  {v}
                </label>
              ))}
            </div>
            <Button onClick={runImport} disabled={importing || !codes.length}>
              {importing ? <Loader2 className="animate-spin" /> : <Database />} Hämta hela listan
            </Button>
            <p className="text-xs text-muted-foreground">Endast bolag med max 100 anställda. Namn, adress, län och storlek. Ställen som redan finns behåller sin status.</p>
          </div>

          <div className="space-y-2 rounded-md border p-3">
            <div className="text-sm font-medium">2. Hämta e-post och telefon</div>
            <p className="text-xs text-muted-foreground">
              SCB tillåter bara några anrop per sekund, så det går i omgångar med de största bolagen först.{stats.pending > 0 && ` Allt kvar tar cirka ${minutes} min; låt sidan vara öppen eller stoppa när du har nog.`}
            </p>
            {enriching ? (
              <Button variant="outline" onClick={() => { stopRef.current = true; }}><Square /> Stoppa ({stats.pending} kvar)</Button>
            ) : (
              <Button variant="outline" onClick={runEnrich} disabled={!stats.pending}><Mail /> Hämta kontaktuppgifter</Button>
            )}
          </div>

          <details className="rounded-md border p-3">
            <summary className="cursor-pointer text-sm font-medium">Lägg till person manuellt (RISE, Kiwa, SBR …)</summary>
            <form onSubmit={add} className="mt-3 grid gap-2 sm:grid-cols-3">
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
          </details>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <div className="relative min-w-48 flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Sök namn, ort eller e-post" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          </div>
          <select className={sel} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-label="E-post">
            <option value="alla">Med och utan e-post</option><option value="med">Med e-post</option><option value="utan">Utan e-post</option>
          </select>
          <select className={sel} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} aria-label="Status">
            <option value="alla">Alla statusar</option>
            {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className={sel} value={f.lan} onChange={(e) => setF({ ...f, lan: e.target.value })} aria-label="Län">
            <option value="alla">Alla län</option>
            {Object.entries(LAN_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className={sel} value={f.sni} onChange={(e) => setF({ ...f, sni: e.target.value })} aria-label="Bransch">
            <option value="alla">Alla branscher</option>
            {Object.entries(PM_SCB_CODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className={sel} value={f.size} onChange={(e) => setF({ ...f, size: e.target.value })} aria-label="Storlek">
            <option value="alla">Alla storlekar</option>
            <option value="2">Minst 1 anställd</option><option value="3">Minst 5 anställda</option>
            <option value="4">Minst 10 anställda</option><option value="5">Minst 20 anställda</option>
          </select>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">{total} träffar</p>
      {!rows ? <p className="text-sm text-muted-foreground">Laddar…</p> : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Inga kontakter matchar.</p>
      ) : rows.map((r) => {
        const m = pmPartnerEmail(r);
        return (
          <Card key={r.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{r.name}</span>
                <Badge variant="secondary">{r.sni ? PM_SCB_CODES[r.sni as PmScbCode] ?? r.sni : PM_ROLES[r.role as PmRole] ?? r.role}</Badge>
                {r.employees_class != null && EMPLOYEE_CLASSES[r.employees_class] && <Badge variant="outline">{EMPLOYEE_CLASSES[r.employees_class]}</Badge>}
                {r.source !== "scb" && <Badge variant="outline">{PM_SOURCES[r.source as PmSource] ?? r.source}</Badge>}
              </div>
              <div className="text-sm text-muted-foreground space-y-0.5">
                {(r.company_name || r.org_nr) && <div>{[r.company_name, r.org_nr && orgNrLabel(r.org_nr)].filter(Boolean).join(" · ")}</div>}
                {(r.street || r.city) && <div className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{[r.street, r.city, r.lan && LAN_NAMES[r.lan]].filter(Boolean).join(", ")}</div>}
                {r.phone && <a className="flex items-center gap-1 underline" href={`tel:${r.phone}`}><Phone className="h-3.5 w-3.5" />{r.phone}</a>}
                <div className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{r.email ?? (r.cfar_nr && !r.enriched_at ? "Kontaktuppgifter ej hämtade än" : "E-post saknas")}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button asChild size="sm" onClick={() => markMailed(r)}><a href={mailtoHref(r.email, m)}><Mail /> Öppna mejl</a></Button>
                <Button size="sm" variant="outline" onClick={() => { void copyMail(r); markMailed(r); }}><Copy /> Kopiera mejl</Button>
                <select className="h-8 rounded-md border border-input bg-background px-2 text-sm" value={r.status} onChange={(e) => void update(r, { status: e.target.value })} aria-label="Status">
                  {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <DismissLeadButton source="konsult" id={r.id} name={r.name} onChange={() => { void load(page, f); void loadStats(); }} />
              </div>
            </CardContent>
          </Card>
        );
      })}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button size="sm" variant="outline" disabled={page === 0} onClick={() => void load(page - 1, f)}>Föregående</Button>
          <span className="text-sm text-muted-foreground">Sida {page + 1} av {pages}</span>
          <Button size="sm" variant="outline" disabled={page + 1 >= pages} onClick={() => void load(page + 1, f)}>Nästa</Button>
        </div>
      )}
    </div>
  );
}
