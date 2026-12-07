import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, ClipboardCheck, Eye, Loader2, UserPlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAppMode } from "@/lib/app-mode";
import { getAppProjectOverview, preregisterAppEmployee } from "@/lib/app-project-access.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/app-projects/$id")({
  ssr: false,
  beforeLoad: async () => { if (!(await supabase.auth.getSession()).data.session) throw redirect({ to: "/login" }); },
  head: () => ({ meta: [{ title: "Byggherre och UE-chef – Byggliggaren" }, { name: "description", content: "Skrivskyddade byggprojektrapporter och företagets egen personal i Byggliggaren-appen." }, { property: "og:title", content: "Projektvy i appen – Byggliggaren" }, { property: "og:description", content: "Projektets rapporter och företagsbegränsad personalvy." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: LimitedProject,
});

function roundItems(value: unknown): { label: string; status: string }[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(v => { if (!v || typeof v !== "object") return []; const r = v as Record<string, unknown>; return typeof r['label'] === "string" ? [{ label: r['label'], status: typeof r['status'] === "string" ? r['status'] : "" }] : []; });
}
function LimitedProject() {
  const { id } = Route.useParams();
  const mode = useAppMode();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const load = useServerFn(getAppProjectOverview), preregister = useServerFn(preregisterAppEmployee);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [pnr, setPnr] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (mode.ready && !mode.native) void navigate({ to: "/projekt", replace: true }); }, [mode.ready, mode.native, navigate]);
  const { data, isLoading, error } = useQuery({ queryKey: ["app-project", id, page], queryFn: () => load({ data: { projectId: id, page } }), enabled: mode.ready && mode.native, refetchInterval: 60000 });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await preregister({ data: { projectId: id, name, personalNumber: pnr.replace(/\D/g, ""), phone } }); await qc.invalidateQueries({ queryKey: ["app-project", id] }); setOpen(false); setName(""); setPnr(""); setPhone(""); toast.success("Personen är föranmäld och finns nu i arbetsplatsens personallista."); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Personen kunde inte föranmälas"); }
    finally { setBusy(false); }
  }
  return <AppShell>{!mode.native && <Link to="/projekt" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />Alla projekt</Link>}
    {isLoading && <p className="mt-6 text-sm text-muted-foreground">Laddar projektet…</p>}
    {error && <p role="alert" className="mt-6 text-sm text-destructive">Du saknar appbehörighet till projektet, eller behörigheten har tagits bort.</p>}
    {data && <div className="mt-4 max-w-3xl space-y-6">
      <header><p className="flex items-center gap-2 text-xs text-muted-foreground"><Eye className="h-4 w-4" />{data.role === "builder" ? "Byggherre · Skrivskyddat" : `UE-chef · ${data.companyName}`}</p><h1 className="mt-2 break-words text-2xl font-semibold">{data.project.name}</h1>{data.project.address && <p className="mt-1 text-sm text-muted-foreground">{data.project.address}</p>}</header>
      <section><h2 className="text-base font-semibold">Närvarande företag</h2><ul className="mt-2 divide-y divide-border">{data.attendance.map(c => <li key={c.company} className="flex justify-between gap-3 py-3 text-sm"><span>{c.company}</span><span className="shrink-0 tabular-nums text-muted-foreground">{c.count} incheckade</span></li>)}</ul>{!data.attendance.length && <p className="mt-2 text-sm text-muted-foreground">Ingen är incheckad.</p>}</section>
      {data.role === "contractor" ? <section className="border-t border-border pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold">Egen personal</h2>{data.project.active && <Button size="sm" onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" />Föranmäl personal</Button>}</div><p className="mt-2 text-xs text-muted-foreground">Avslutade, granskade timmar i projektet.</p><ul className="mt-3 divide-y divide-border">{data.workers.map(w => <li key={w.id} className="flex justify-between gap-3 py-3"><div className="min-w-0"><p className="text-sm font-medium">{w.name}</p><p className={`mt-1 text-xs ${w.unresolved ? "text-warning" : "text-muted-foreground"}`}>{w.unresolved ? "Avvikande pass behöver granskas av projektadministratören" : w.onSite ? "Incheckad" : "Utcheckad"}</p></div><span className="shrink-0 text-sm tabular-nums">{w.hours.toLocaleString("sv-SE")} h</span></li>)}</ul></section> : <>
        <section className="border-t border-border pt-5"><h2 className="text-base font-semibold">Entreprenaddagbok</h2>{data.entries.map(e => <article key={e.id} className="border-b border-border py-4"><h3 className="text-sm font-semibold">{e.entry_date}</h3>{e.weather && <p className="mt-1 text-xs text-muted-foreground">{e.weather}</p>}{[["Utfört arbete", e.work], ["Hinder", e.obstacles], ["Händelser", e.incidents], ["Instruktioner", e.instructions], ["Leveranser", e.deliveries]].map(([label, value]) => value ? <div key={label} className="mt-3"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="mt-1 whitespace-pre-wrap text-sm">{value}</p></div> : null)}</article>)}{!data.entries.length && <p className="mt-3 text-sm text-muted-foreground">Inga dagsrapporter att visa.</p>}</section>
        <section className="border-t border-border pt-5"><h2 className="flex items-center gap-2 text-base font-semibold"><ClipboardCheck className="h-4 w-4" />Godkända skyddsronder</h2>{data.rounds.map(r => <details key={r.id} className="border-b border-border py-4"><summary className="cursor-pointer text-sm font-medium">Nr {r.round_no} · {r.round_date}</summary><p className="mt-3 text-xs text-muted-foreground">Godkänt av {r.signed_name}{r.signed_at ? ` · ${new Date(r.signed_at).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" })}` : ""}</p><ul className="mt-3 divide-y divide-border">{roundItems(r.items).map((i, n) => <li key={n} className="flex justify-between gap-3 py-2 text-sm"><span>{i.label}</span><span className="shrink-0 text-muted-foreground">{i.status === "ok" ? "OK" : i.status === "deviation" ? "Avvikelse" : "Ej aktuellt"}</span></li>)}</ul>{r.note && <p className="mt-3 whitespace-pre-wrap text-sm">{r.note}</p>}</details>)}{!data.rounds.length && <p className="mt-3 text-sm text-muted-foreground">Inga godkända protokoll att visa.</p>}</section>
        <div className="flex items-center justify-end gap-2"><Button variant="outline" size="icon" aria-label="Nyare rapporter" disabled={!page} onClick={() => setPage(p => Math.max(0, p - 1))}><ChevronLeft className="h-4 w-4" /></Button><Button variant="outline" size="icon" aria-label="Äldre rapporter" disabled={!data.hasMore} onClick={() => setPage(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button></div>
      </>}
    </div>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Föranmäl personal</DialogTitle></DialogHeader><form onSubmit={submit} className="space-y-4"><div className="space-y-1"><Label htmlFor="app-worker-name">Namn</Label><Input id="app-worker-name" value={name} onChange={e => setName(e.target.value)} maxLength={200} required /></div><div className="space-y-1"><Label htmlFor="app-worker-pnr">Personnummer</Label><Input id="app-worker-pnr" value={pnr} onChange={e => setPnr(e.target.value)} inputMode="numeric" maxLength={13} required /></div><div className="space-y-1"><Label htmlFor="app-worker-phone">Telefon (valfritt)</Label><Input id="app-worker-phone" value={phone} onChange={e => setPhone(e.target.value)} type="tel" maxLength={50} /></div><Button type="submit" className="w-full" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}Föranmäl</Button></form></DialogContent></Dialog>
  </AppShell>;
}