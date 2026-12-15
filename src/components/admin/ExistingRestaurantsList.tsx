import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Copy, Loader2, Mail, MapPin, Phone, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DismissLeadButton } from "@/components/admin/DismissLeadButton";
import { listScbExisting, markScbMailed, setScbStatus } from "@/lib/scb-restaurants.functions";
import {
  EXISTING_VIEWS, EXISTING_VIEW_LABELS, SCB_SNI_CODES, SCB_STATUSES, SCB_STATUS_LABELS, mailHtml, mailtoHref, niceCase, orgNrLabel,
  scbExistingEmail, scbExistingFollowupEmail, type ExistingView, type ScbSni, type ScbStatus,
} from "@/lib/scb-restaurants";

type Page = Awaited<ReturnType<typeof listScbExisting>>;
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short" });
const n = (v: number) => v.toLocaleString("sv-SE");

/** Befintliga restauranger mejlas för hand från administratörens egen e-postapp, på samma sätt som listan med nya restauranger. */
export function ExistingRestaurantsList() {
  const load = useServerFn(listScbExisting);
  const markMailed = useServerFn(markScbMailed);
  const setStatus = useServerFn(setScbStatus);
  const [view, setView] = useState<ExistingView>("ej_mejlade");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => { setTerm(q.trim()); setPage(0); }, 400);
    return () => clearTimeout(t);
  }, [q]);

  const reload = useCallback(async () => {
    setLoading(true);
    try { setData(await load({ data: { view, q: term, page } })); }
    catch (e: any) { toast.error(e?.message ?? "Kunde inte läsa listan"); }
    finally { setLoading(false); }
  }, [load, view, term, page]);
  useEffect(() => { void reload(); }, [reload]);

  const mailFor = (r: any) => (r.contacted_at ? scbExistingFollowupEmail(r) : scbExistingEmail(r));
  const kindFor = (r: any) => (r.contacted_at ? "followup" as const : "welcome" as const);
  async function mark(r: any) {
    try { await markMailed({ data: { cfarNr: r.cfar_nr, kind: kindFor(r) } }); await reload(); }
    catch (e: any) { toast.error(e?.message ?? "Mejlet öppnades, men raden kunde inte markeras som mejlad"); }
  }
  async function openMail(r: any) {
    const m = mailFor(r);
    // Gmail-appen i iPhone tar bort radbrytningar i förifyllda mejl; texten läggs därför även i urklipp.
    try { await navigator.clipboard.writeText(m.body); toast.success("Texten är även kopierad – klistra in den om styckena slagits ihop"); } catch { /* urklipp ej tillgängligt */ }
    window.location.href = mailtoHref(r.email, m);
    await mark(r);
  }
  async function copyMail(r: any) {
    const m = mailFor(r);
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({
          "text/plain": new Blob([m.body], { type: "text/plain" }),
          "text/html": new Blob([mailHtml(m.body)], { type: "text/html" }),
        })]);
      } else await navigator.clipboard.writeText(m.body);
    } catch { toast.error("Kunde inte kopiera"); return; }
    toast.success(`Kopierat med klickbar länk. Ämne: ${m.subject}`);
    await mark(r);
  }
  async function changeStatus(cfarNr: number, status: ScbStatus) {
    try { await setStatus({ data: { cfarNr, status } }); await reload(); }
    catch (e: any) { toast.error(e?.message ?? "Kunde inte spara"); }
  }

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / (data?.pageSize ?? 50)));
  return (
    <Card data-testid="existing-restaurants-list">
      <CardHeader>
        <CardTitle>Mejla befintliga restauranger</CardTitle>
        <CardDescription>
          Fungerar som listan med nya restauranger: Mejl 1 öppnar det färdiga mejlet i din egen e-postapp och raden markeras som mejlad.
          Efter sju dagar visas stället under Dags för uppföljning.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {EXISTING_VIEWS.map((v) => (
            <Button key={v} size="sm" variant={view === v ? "default" : "outline"} onClick={() => { setView(v); setPage(0); }}>{EXISTING_VIEW_LABELS[v]}</Button>
          ))}
          <div className="relative w-full sm:ml-auto sm:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Sök namn, ort eller e-post" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {data ? `${n(total)} ställen` : "Laddar…"}
        </p>
        {data && rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {term ? "Inga ställen matchar sökningen." : view === "ej_mejlade" ? "Inga ställen med e-post väntar på första mejlet. Hämta fler kontaktuppgifter ovan."
              : view === "uppfoljning" ? "Ingen uppföljning väntar just nu." : "Inga ställen är mejlade än."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((r: any) => {
              const name = niceCase(r.name || r.company_name) || "Namn saknas";
              const followedUp = !!r.contacted_at && !!r.followup_sent_at;
              return (
                <li key={r.cfar_nr} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-medium">
                      <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
                      <Badge variant="secondary">{SCB_SNI_CODES[r.sni as ScbSni] ?? r.sni}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                      {r.name && r.company_name && r.company_name !== r.name ? `${niceCase(r.company_name)} · ` : ""}{orgNrLabel(r.pe_org_nr)}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                      <span className="inline-flex min-w-0 items-center gap-1"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="[overflow-wrap:anywhere]">{[r.street, r.post_nr, r.city].filter(Boolean).join(", ")}</span></span>
                      {r.phone && !r.phone_blocked && <a className="inline-flex items-center gap-1 underline" href={`tel:${r.phone}`}><Phone className="h-3.5 w-3.5" />{r.phone}</a>}
                      <span className="inline-flex min-w-0 items-center gap-1"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="[overflow-wrap:anywhere]">{r.email}</span></span>
                    </div>
                    {r.contacted_at && (
                      <div className="text-xs text-muted-foreground">
                        Mejl 1 {day.format(new Date(r.contacted_at))}
                        {r.followup_sent_at && ` · Uppföljning ${day.format(new Date(r.followup_sent_at))}`}
                        {r.invite_opened_at && ` · Öppnade startlänken ${day.format(new Date(r.invite_opened_at))}`}
                        {r.registered_at && ` · Registrerade sig ${day.format(new Date(r.registered_at))}`}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    {!followedUp && (
                      <>
                        <Button size="sm" onClick={() => void openMail(r)}><Mail />{r.contacted_at ? "Uppföljning" : "Mejl 1"}</Button>
                        <Button size="icon" variant="outline" className="h-9 w-9" aria-label={`Kopiera mejlet till ${name}`} title="Kopiera mejlet" onClick={() => void copyMail(r)}><Copy /></Button>
                      </>
                    )}
                    <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" aria-label={`Status för ${name}`} value={r.status}
                      onChange={(e) => void changeStatus(r.cfar_nr, e.target.value as ScbStatus)}>
                      {SCB_STATUSES.map((s) => <option key={s} value={s}>{SCB_STATUS_LABELS[s]}</option>)}
                    </select>
                    <DismissLeadButton source="restaurang_befintlig" id={r.cfar_nr} name={name} onChange={() => void reload()} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between gap-2 text-sm">
            <Button size="sm" variant="outline" disabled={page === 0 || loading} onClick={() => setPage((p) => Math.max(0, p - 1))}><ChevronLeft /> Föregående</Button>
            <span className="text-muted-foreground">Sida {page + 1} av {n(pages)}</span>
            <Button size="sm" variant="outline" disabled={page + 1 >= pages || loading} onClick={() => setPage((p) => p + 1)}>Nästa <ChevronRight /></Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
