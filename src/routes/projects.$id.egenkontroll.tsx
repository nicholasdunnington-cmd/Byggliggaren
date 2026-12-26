import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, ClipboardCheck, Download, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormDialogContent } from "@/components/FormDialogContent";
import { deliverFile } from "@/lib/app-share";
import { askConfirm } from "@/components/ConfirmHost";
import { fetchProject } from "@/lib/queries";
import { localDate } from "@/lib/hours";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { SelfcheckForm } from "@/components/personalloggen/SelfcheckForm";
import { SelfcheckHelp } from "@/components/personalloggen/SelfcheckHelp";
import {
  SELFCHECK_FREQUENCY_LABEL, SELFCHECK_PRESETS, SELFCHECK_TEMPLATE, dayStatus, formatTemp, limitLabel, monthRange, parseTemp,
  periodRange, pointActiveOn, selfcheckEnabled,
  type SelfcheckEntry, type SelfcheckFrequency, type SelfcheckKind, type SelfcheckLog, type SelfcheckPoint, type SelfcheckTemplatePoint,
} from "@/lib/selfcheck";

// Bekräftelser visas upptill så att de inte täcker signeringsknappen längst ner.
const TOP = { position: "top-center" } as const;

export const Route = createFileRoute("/projects/$id/egenkontroll")({
  head: () => restaurantPageHead("Egenkontroll", "Temperaturlogg, rutiner och avvikelser för verksamhetens egenkontroll, med rapport att visa vid inspektion."),
  component: SelfcheckPage,
});

const POINT_COLS = "id, name, kind, frequency, min_temp, max_temp, help_key, sort, archived_at, created_at";
const LOG_COLS = "id, point_id, log_date, value, ok, limit_min, limit_max, action, note, signed_by_name, signed_at";
type View = "today" | "overview" | "points";
type Editing = { id: string | null; name: string; kind: SelfcheckKind; frequency: SelfcheckFrequency; min: string; max: string; help_key: string | null };

function shift(date: string, days: number) { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
function dayLabel(date: string) {
  const t = new Date(`${date}T12:00:00Z`).toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" }).replace(/\.$/, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function numText(n: number | null) { return n == null ? "" : String(n).replace(".", ","); }

async function loadLogs(projectId: string, from: string, to: string) {
  const all: SelfcheckLog[] = [];
  for (let page = 0; page < 20; page++) {
    const { data, error } = await supabase.from("selfcheck_logs").select(LOG_COLS).eq("project_id", projectId)
      .gte("log_date", from).lte("log_date", to).order("signed_at").order("id").range(page * 1000, page * 1000 + 999);
    if (error) throw error;
    all.push(...((data ?? []) as SelfcheckLog[]));
    if ((data?.length ?? 0) < 1000) break;
  }
  return all;
}

function SelfcheckPage() {
  const { id } = useParams({ from: "/projects/$id/egenkontroll" });
  const qc = useQueryClient();
  const today = localDate(new Date().toISOString());
  const [date, setDate] = useState(today);
  const [view, setView] = useState<View>("today");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [saving, setSaving] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfFile, setPdfFile] = useState<Blob | null>(null);

  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const { data: me } = useQuery({
    queryKey: ["selfcheck-me", id],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Du är inte inloggad");
      const [{ data: profile }, { data: admin }, { data: member }] = await Promise.all([
        supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
        supabase.rpc("is_project_attendance_admin", { _user: user.id, _project: id }),
        supabase.rpc("is_project_member", { _user: user.id, _project: id }),
      ]);
      return { id: user.id, name: profile?.full_name?.trim() || user.email || "Ansvarig", admin: admin === true, member: member === true };
    },
  });
  const { data: allPoints, isLoading, error } = useQuery({
    queryKey: ["selfcheck-points", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("selfcheck_points").select(POINT_COLS).eq("project_id", id).order("sort").order("created_at");
      if (error) throw error;
      return (data ?? []) as SelfcheckPoint[];
    },
  });
  const range = useMemo(() => {
    const m = monthRange(date); const w = periodRange("weekly", date);
    return { from: w.from < m.from ? w.from : m.from, to: w.to > m.to ? w.to : m.to };
  }, [date]);
  const { data: logs } = useQuery({ queryKey: ["selfcheck-logs", id, range.from, range.to], queryFn: () => loadLogs(id, range.from, range.to) });

  useEffect(() => { setPdfFile(null); }, [date, logs]);

  if (project && !selfcheckEnabled(project as { site_brand?: string; selfcheck_enabled?: boolean })) {
    return <p className="text-sm text-muted-foreground">Egenkontrollen är inte påslagen för den här verksamheten. Slå på den under Inställningar → Funktioner.</p>;
  }
  if (isLoading || !me) return <p className="text-sm text-muted-foreground">Laddar egenkontrollen…</p>;
  if (error) return <p role="alert" className="text-sm text-destructive">Egenkontrollen kunde inte öppnas. Försök igen om en stund.</p>;

  const points = allPoints ?? [];
  const active = points.filter((p) => pointActiveOn(p, date));
  const current = points.filter((p) => !p.archived_at);
  const month = monthRange(date);
  const monthLogs = (logs ?? []).filter((l) => l.log_date >= month.from && l.log_date <= month.to);
  const deviations = monthLogs.filter((l) => !l.ok).sort((a, b) => b.signed_at.localeCompare(a.signed_at));
  const pointName = (pid: string) => points.find((p) => p.id === pid)?.name ?? "Borttagen punkt";
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["selfcheck-points", id] }), qc.invalidateQueries({ queryKey: ["selfcheck-logs", id] })]);

  async function sign(entries: SelfcheckEntry[]) {
    const { error } = await supabase.from("selfcheck_logs").insert(entries.map((e) => ({
      project_id: id, point_id: e.pointId, log_date: date, value: e.value, ok: e.ok, action: e.action, note: e.note,
      signed_by_name: me!.name, signed_by_user: me!.id,
    })));
    if (error) throw new Error("Kunde inte spara. Försök igen.");
    await refresh();
    toast.success(entries.some((e) => !e.ok) ? "Signerat – avvikelsen är sparad med åtgärd" : "Signerat", TOP);
  }
  async function useTemplate() {
    setSaving(true);
    const { error } = await supabase.from("selfcheck_points").insert(SELFCHECK_TEMPLATE.map((p, i) => ({ ...p, project_id: id, sort: i })));
    setSaving(false);
    if (error) { toast.error("Kunde inte lägga upp grundmallen"); return; }
    await refresh();
    toast.success("Grundmallen är upplagd – anpassa den under Kontrollpunkter", TOP);
  }
  function startEdit(p?: SelfcheckPoint | SelfcheckTemplatePoint) {
    setEditing({
      id: p && "id" in p ? p.id : null, name: p?.name ?? "", kind: p?.kind ?? "temp", frequency: p?.frequency ?? "daily",
      min: numText(p?.min_temp ?? null), max: numText(p?.max_temp ?? null), help_key: p?.help_key ?? "allman",
    });
  }
  async function savePoint() {
    if (!editing) return;
    const name = editing.name.trim();
    if (!name) { toast.error("Ge kontrollpunkten ett namn"); return; }
    const min = editing.kind === "temp" && editing.min.trim() ? parseTemp(editing.min) : null;
    const max = editing.kind === "temp" && editing.max.trim() ? parseTemp(editing.max) : null;
    if (editing.kind === "temp" && ((editing.min.trim() && min == null) || (editing.max.trim() && max == null) || (min != null && max != null && min > max))) {
      toast.error("Kontrollera gränsvärdena"); return;
    }
    setSaving(true);
    const row = { name, kind: editing.kind, frequency: editing.frequency, min_temp: min, max_temp: max, help_key: editing.help_key };
    const { error } = editing.id
      ? await supabase.from("selfcheck_points").update(row).eq("id", editing.id)
      : await supabase.from("selfcheck_points").insert({ ...row, project_id: id, sort: Math.max(-1, ...points.map((p) => p.sort)) + 1 });
    setSaving(false);
    if (error) { toast.error("Kunde inte spara kontrollpunkten"); return; }
    setEditing(null);
    await refresh();
    toast.success(editing.id ? "Kontrollpunkten är uppdaterad" : `${name} är tillagd`, TOP);
  }
  async function archive(p: SelfcheckPoint) {
    if (!(await askConfirm({ title: `Ta bort ${p.name}?`, description: "Punkten försvinner från dagens kontroller. Det som redan är signerat finns kvar i historiken och rapporten.", confirmLabel: "Ta bort", cancelLabel: "Avbryt" }))) return;
    const { error } = await supabase.from("selfcheck_points").update({ archived_at: new Date().toISOString() }).eq("id", p.id);
    if (error) { toast.error("Kunde inte ta bort kontrollpunkten"); return; }
    await refresh();
  }
  async function preparePdf() {
    setPdfBusy(true);
    try {
      const { createSelfcheckPdf } = await import("@/lib/selfcheck-pdf");
      const bytes = await createSelfcheckPdf({ project: project as never, from: month.from, to: month.to, today, points, logs: monthLogs });
      setPdfFile(new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }));
    } catch { toast.error("Rapporten kunde inte skapas"); } finally { setPdfBusy(false); }
  }

  const tabs: { key: View; label: string }[] = [{ key: "today", label: "Kontroller" }, { key: "overview", label: "Översikt och rapport" }, ...(me.admin ? [{ key: "points" as const, label: "Kontrollpunkter" }] : [])];
  const status = dayStatus(points, logs ?? [], date);

  return (
    <section className="max-w-3xl">
      <div className="restaurant-page-heading flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Egenkontroll</h1>
          <p className="restaurant-heading-description mt-0.5 text-sm text-muted-foreground">Temperaturer och rutiner – signerat och klart att visa vid inspektion.</p>
        </div>
      </div>
      <div role="tablist" aria-label="Egenkontroll" className="mt-4 flex gap-1 border-b border-border">
        {tabs.map((t) => (
          <button key={t.key} role="tab" type="button" aria-selected={view === t.key} onClick={() => setView(t.key)}
            className={"-mb-px border-b-2 px-3 py-2 text-sm font-medium " + (view === t.key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{t.label}</button>
        ))}
      </div>

      {current.length === 0 && view !== "points" ? (
        <div className="mt-5 rounded-lg border border-border bg-card p-5">
          <ClipboardCheck className="h-6 w-6 text-primary" aria-hidden="true" />
          <h2 className="mt-2 text-base font-semibold">Kom igång med en färdig grundmall</h2>
          <p className="mt-1 text-sm text-muted-foreground">Kyl, frys, varmhållning, rengöring, hygien, diskmaskin, skadedjur och varumottagning läggs upp åt er. Ni kan lägga till fler kylar, byta namn och ändra gränsvärden när som helst.</p>
          {me.admin
            ? <div className="mt-4 flex flex-wrap gap-2"><Button onClick={useTemplate} disabled={saving} className="gap-2">{saving && <Loader2 className="h-4 w-4 animate-spin" />}Använd grundmallen</Button><Button variant="outline" onClick={() => { setView("points"); startEdit(); }}>Börja från tomt</Button></div>
            : <p className="mt-3 text-sm text-muted-foreground">Be den som är ansvarig för verksamheten att lägga upp kontrollpunkterna.</p>}
        </div>
      ) : view === "today" ? (
        <div className="mt-4">
          <div className="mb-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Föregående dag" onClick={() => setDate(shift(date, -1))}><ChevronLeft className="h-4 w-4" /></Button>
            <div className="min-w-0 text-center">
              <h2 className="truncate text-base font-semibold">{date === today ? `Idag · ${dayLabel(date)}` : dayLabel(date)}</h2>
              <p className="text-xs text-muted-foreground">{status.total === 0 ? "Inga dagliga kontroller" : `${status.done} av ${status.total} dagliga kontroller signerade`}{date !== today && <> · <button type="button" className="underline underline-offset-2" onClick={() => setDate(today)}>Till idag</button></>}</p>
            </div>
            <Button variant="outline" size="icon" aria-label="Nästa dag" disabled={date >= today} onClick={() => setDate(shift(date, 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
          <SelfcheckForm points={active} logs={logs ?? []} date={date} signerName={me.name} canSign={me.member} onSign={sign} />
        </div>
      ) : view === "overview" ? (
        <div className="mt-4 space-y-5">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Föregående månad" onClick={() => setDate(shift(month.from, -1))}><ChevronLeft className="h-4 w-4" /></Button>
            <h2 className="text-center text-base font-semibold capitalize">{new Date(`${month.from}T12:00:00Z`).toLocaleDateString("sv-SE", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
            <Button variant="outline" size="icon" aria-label="Nästa månad" disabled={month.to >= today} onClick={() => setDate(shift(month.to, 1) > today ? today : shift(month.to, 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs" aria-label="Månadsöversikt">
            {["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"].map((d) => <span key={d} className="py-1 text-muted-foreground">{d}</span>)}
            {Array.from({ length: (new Date(`${month.from}T12:00:00Z`).getUTCDay() + 6) % 7 }, (_, i) => <span key={`pad-${i}`} />)}
            {Array.from({ length: Number(month.to.slice(8)) }, (_, i) => {
              const d = `${month.from.slice(0, 8)}${String(i + 1).padStart(2, "0")}`;
              const s = dayStatus(points, logs ?? [], d);
              const future = d > today;
              const tone = future || s.total === 0 ? "bg-muted/40 text-muted-foreground" : s.status === "complete" ? "bg-success/15 text-foreground" : s.status === "partial" ? "bg-amber-500/15 text-foreground" : "bg-muted text-muted-foreground";
              const label = future ? "kommande" : s.status === "complete" ? "alla dagliga kontroller gjorda" : s.status === "partial" ? `${s.done} av ${s.total} gjorda` : "inga kontroller";
              return (
                <button key={d} type="button" disabled={future} aria-label={`${i + 1}: ${label}${s.deviations ? `, ${s.deviations} avvikelse` : ""}`} onClick={() => { setDate(d); setView("today"); }}
                  className={`relative rounded-md py-2 font-medium ${tone} ${s.deviations ? "ring-1 ring-destructive" : ""}`}>{i + 1}</button>
              );
            })}
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-success/40" />Alla dagliga gjorda</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500/40" />Delvis</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm ring-1 ring-destructive" />Avvikelse</span>
          </p>
          <div>
            <h3 className="text-sm font-semibold">Avvikelser och åtgärder</h3>
            {deviations.length === 0 ? <p className="mt-1 text-sm text-muted-foreground">Inga avvikelser den här månaden.</p> : (
              <ul className="mt-2 divide-y divide-border rounded-lg border border-border bg-card">
                {deviations.map((l) => (
                  <li key={l.id} className="p-3 text-sm">
                    <p className="flex flex-wrap items-center gap-x-2 font-medium"><AlertTriangle className="h-4 w-4 text-destructive" aria-hidden="true" />{pointName(l.point_id)}{l.value != null && <span className="text-destructive">{formatTemp(l.value)}</span>}<span className="text-xs font-normal text-muted-foreground">{l.log_date}</span></p>
                    <p className="mt-0.5 text-muted-foreground">Åtgärd: {l.action} · {l.signed_by_name}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="text-sm font-semibold">Rapport vid inspektion</h3>
            <p className="mt-1 text-sm text-muted-foreground">Månadens signerade kontroller och avvikelser som PDF – visa den på skärmen eller skicka den till inspektören.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {pdfFile
                ? <Button className="gap-2" onClick={() => { void deliverFile(pdfFile, `egenkontroll-${month.from.slice(0, 7)}.pdf`); }}><Download className="h-4 w-4" />Ladda ner PDF</Button>
                : <Button onClick={preparePdf} disabled={pdfBusy} className="gap-2">{pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Förbered PDF</Button>}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Lägg till det ni kontrollerar, till exempel en kyl till. Ändrade gränsvärden gäller framåt.</p>
            <Button onClick={() => startEdit()} className="gap-1.5"><Plus className="h-4 w-4" />Lägg till kontrollpunkt</Button>
          </div>
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card">
            {current.length === 0 && <li className="p-4 text-sm text-muted-foreground">Inga kontrollpunkter ännu.</li>}
            {current.map((p) => (
              <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-0.5 text-sm font-medium"><span className="truncate">{p.name}</span><SelfcheckHelp helpKey={p.help_key} name={p.name} /></p>
                  <p className="text-xs text-muted-foreground">{SELFCHECK_FREQUENCY_LABEL[p.frequency]}{p.kind === "temp" ? ` · ${limitLabel(p.min_temp, p.max_temp) || "temperatur utan gräns"}` : " · bockas av"}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon" aria-label={`Ändra ${p.name}`} onClick={() => startEdit(p)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" aria-label={`Ta bort ${p.name}`} onClick={() => archive(p)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <FormDialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-base">{editing?.id ? "Ändra kontrollpunkt" : "Lägg till kontrollpunkt"}</DialogTitle></DialogHeader>
          {editing && (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void savePoint(); }}>
              {!editing.id && (
                <div className="flex flex-wrap gap-1.5" aria-label="Snabbval">
                  {SELFCHECK_PRESETS.map((pr) => <button key={pr.label} type="button" onClick={() => startEdit(pr.point)} className="rounded-full border border-border px-2.5 py-1 text-xs hover:bg-muted">{pr.label}</button>)}
                </div>
              )}
              <div className="space-y-1"><Label htmlFor="sc-name">Namn</Label><Input id="sc-name" value={editing.name} maxLength={80} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="T.ex. Kyl 2 eller Pizzabänk" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label htmlFor="sc-kind">Typ</Label>
                  <select id="sc-kind" value={editing.kind} onChange={(e) => setEditing({ ...editing, kind: e.target.value as SelfcheckKind })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                    <option value="temp">Temperatur</option><option value="check">Bockas av</option>
                  </select></div>
                <div className="space-y-1"><Label htmlFor="sc-freq">Hur ofta</Label>
                  <select id="sc-freq" value={editing.frequency} onChange={(e) => setEditing({ ...editing, frequency: e.target.value as SelfcheckFrequency })} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                    {(Object.keys(SELFCHECK_FREQUENCY_LABEL) as SelfcheckFrequency[]).map((f) => <option key={f} value={f}>{SELFCHECK_FREQUENCY_LABEL[f]}</option>)}
                  </select></div>
              </div>
              {editing.kind === "temp" && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1"><Label htmlFor="sc-min">Lägst (°C)</Label><Input id="sc-min" value={editing.min} onChange={(e) => setEditing({ ...editing, min: e.target.value })} placeholder="T.ex. 60" /></div>
                  <div className="space-y-1"><Label htmlFor="sc-max">Högst (°C)</Label><Input id="sc-max" value={editing.max} onChange={(e) => setEditing({ ...editing, max: e.target.value })} placeholder="T.ex. 8 eller -18" /></div>
                </div>
              )}
              <DialogFooter><Button type="submit" className="w-full" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Spara</Button></DialogFooter>
            </form>
          )}
        </FormDialogContent>
      </Dialog>
    </section>
  );
}
