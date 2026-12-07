import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, BellRing, Camera, Check, ChevronLeft, ChevronRight, ClipboardCheck, Download, Loader2, Lock, Minus, Plus, Settings, ShieldCheck, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { askConfirm } from "@/components/ConfirmHost";
import { compressDiaryPhoto } from "@/lib/diary";
import { localDate } from "@/lib/hours";
import type { SafetyDeviation, SafetyRound, SafetyRoundReport } from "@/lib/safety-round.functions";
import type { loadSafetyRounds } from "@/lib/safety-round.functions";
import { OTHER_CATEGORY, SAFETY_ROUND_DISCLAIMER, WEEKDAYS, customItemId, groupItems, intervalLabel, roundProgress, signBlockers, type ItemStatus, type Participant, type RoundItem } from "@/lib/safety-round";
import { APP_WEB_MANAGED_TEXT, useAppMode } from "@/lib/app-mode";
import { AppAddonLocked } from "@/components/AppAddonLocked";


type RoundsData = Awaited<ReturnType<typeof loadSafetyRounds>>;
type Call<I, O> = (opts: { data: I }) => Promise<O>;
/** Samma skyddsrond för inloggad administratör och för incheckad BAS-U/skyddsombud; bara anropen skiljer. */
export type SafetyRoundApi = {
  load: Call<{ projectId: string; page: number }, RoundsData>;
  start: Call<{ projectId: string }, unknown>;
  save: Call<{ projectId: string; roundId: string; date: string; responsibleName: string; repName: string; participants: Participant[]; items: RoundItem[]; note: string }, unknown>;
  saveDeviation: Call<{ projectId: string; roundId: string; itemId: string; description: string; action: string; responsible: string; dueDate: string | null; photo: { path: string } | { base64: string } | null }, SafetyDeviation>;
  sign: Call<{ projectId: string; roundId: string; name: string; approved: true; repConfirmed: boolean }, unknown>;
  resolve: Call<{ projectId: string; deviationId: string; resolved: boolean; name: string }, unknown>;
  removeDraft: Call<{ projectId: string; roundId: string }, unknown>;
  loadReport: Call<{ projectId: string; roundId: string }, SafetyRoundReport>;
};
const ApiContext = createContext<SafetyRoundApi | null>(null);
function useApi() {
  const api = useContext(ApiContext);
  if (!api) throw new Error("SafetyRoundView saknar api");
  return api;
}

const STATUS: { value: Exclude<ItemStatus, "">; label: string; icon: typeof Check; on: string }[] = [
  { value: "ok", label: "OK", icon: Check, on: "border-success bg-success text-success-foreground" },
  { value: "deviation", label: "Avvikelse", icon: X, on: "border-destructive bg-destructive text-destructive-foreground" },
  { value: "na", label: "Ej aktuellt", icon: Minus, on: "border-muted-foreground bg-muted-foreground text-background" },
];

function usePdf() {
  const { loadReport } = useApi();
  const [ready, setReady] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => () => { Object.values(ready).forEach((u) => URL.revokeObjectURL(u)); }, [ready]);
  async function prepare(projectId: string, roundId: string) {
    setBusy(roundId);
    try {
      const report = await loadReport({ data: { projectId, roundId } });
      const { createSafetyRoundPdf } = await import("@/lib/safety-round-pdf");
      const bytes = await createSafetyRoundPdf(report);
      const url = URL.createObjectURL(new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }));
      setReady((r) => ({ ...r, [roundId]: url }));
    } catch (e) { toast.error(e instanceof Error ? e.message : "Protokollet kunde inte förberedas"); }
    finally { setBusy(null); }
  }
  return { ready, busy, prepare };
}

function PdfButton({ projectId, round, pdf, size = "sm" }: { projectId: string; round: { id: string; roundNo: number; date: string }; pdf: ReturnType<typeof usePdf>; size?: "sm" | "default" }) {
  const url = pdf.ready[round.id];
  if (url) return <Button asChild size={size} variant="outline"><a href={url} download={`skyddsrond-${round.roundNo}-${round.date}.pdf`}><Download className="h-4 w-4" />Ladda ner PDF</a></Button>;
  return <Button size={size} variant="outline" disabled={pdf.busy === round.id} onClick={() => void pdf.prepare(projectId, round.id)}>{pdf.busy === round.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Förbered PDF</Button>;
}

function OpenDeviations({ projectId, items, writable }: { projectId: string; items: SafetyDeviation[]; writable: boolean }) {
  const qc = useQueryClient();
  const { resolve } = useApi();
  const [busy, setBusy] = useState<string | null>(null);
  if (!items.length) return null;
  async function toggle(d: SafetyDeviation) {
    setBusy(d.id);
    try { await resolve({ data: { projectId, deviationId: d.id, resolved: true, name: "" } }); await qc.invalidateQueries({ queryKey: ["safety-rounds", projectId] }); toast.success("Avvikelsen är markerad som åtgärdad"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Avvikelsen kunde inte uppdateras"); }
    finally { setBusy(null); }
  }
  const today = localDate(new Date().toISOString());
  return <section className="mt-6 rounded-lg border border-warning/50 bg-warning/5 p-4" aria-label="Öppna avvikelser">
    <h2 className="flex items-center gap-2 text-sm font-semibold"><AlertTriangle className="h-4 w-4 text-warning" />Öppna avvikelser från tidigare ronder ({items.length})</h2>
    <ul className="mt-3 divide-y divide-border">
      {items.map((d) => <li key={d.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
        <Checkbox id={`resolve-${d.id}`} className="mt-0.5 h-6 w-6 rounded-md" checked={false} disabled={!writable || busy === d.id} onCheckedChange={() => void toggle(d)} aria-label={`Markera ${d.itemLabel} som åtgärdad`} />
        <label htmlFor={`resolve-${d.id}`} className="min-w-0 text-sm">
          <span className="block font-medium">{d.itemLabel}</span>
          <span className="block text-muted-foreground">{d.description}</span>
          <span className={`mt-1 block text-xs ${d.dueDate && d.dueDate < today ? "text-destructive" : "text-muted-foreground"}`}>{[d.responsible && `Ansvarig: ${d.responsible}`, d.dueDate && `Klart senast ${d.dueDate}`].filter(Boolean).join(" · ") || "Ingen ansvarig angiven"}</span>
        </label>
      </li>)}
    </ul>
    {writable && <p className="mt-1 text-xs text-muted-foreground">Bocka i rutan när bristen är åtgärdad. Datum och namn sparas i protokollet.</p>}
  </section>;
}

function DeviationForm({ projectId, round, item, existing, people, disabled, beforeSave, onSaved }: {
  projectId: string; round: SafetyRound; item: RoundItem; existing: SafetyDeviation | undefined; people: string[]; disabled: boolean; beforeSave: () => Promise<void>; onSaved: (d: SafetyDeviation) => void;
}) {
  const { saveDeviation: save } = useApi();
  const [description, setDescription] = useState(existing?.description ?? "");
  const [action, setAction] = useState(existing?.action ?? "");
  const [responsible, setResponsible] = useState(existing?.responsible ?? "");
  const [dueDate, setDueDate] = useState(existing?.dueDate ?? "");
  const [photo, setPhoto] = useState<{ path?: string; base64?: string; url: string } | null>(existing?.photoUrl && existing.photoPath ? { path: existing.photoPath, url: existing.photoUrl } : null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(!existing);
  const file = useRef<HTMLInputElement>(null);
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setDirty(true); };
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    setBusy(true);
    try { const base64 = await compressDiaryPhoto(f); setPhoto({ base64, url: `data:image/jpeg;base64,${base64}` }); setDirty(true); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Bilden kunde inte förberedas"); } finally { setBusy(false); }
  }
  async function submit() {
    if (!description.trim()) { toast.error("Beskriv bristen"); return; }
    setBusy(true);
    try {
      await beforeSave();
      const saved = await save({ data: { projectId, roundId: round.id, itemId: item.id, description, action, responsible, dueDate: dueDate || null, photo: photo ? (photo.path ? { path: photo.path } : { base64: photo.base64 ?? "" }) : null } });
      onSaved(saved); setDirty(false); toast.success("Avvikelsen är sparad");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Avvikelsen kunde inte sparas"); } finally { setBusy(false); }
  }
  const off = disabled || busy;
  return <div className="mt-3 space-y-3 rounded-md border border-destructive/40 bg-destructive/5 p-3">
    <div><Label htmlFor={`dev-desc-${item.id}`}>Vad är bristen?</Label><Textarea id={`dev-desc-${item.id}`} rows={2} className="mt-1" maxLength={2000} value={description} disabled={off} onChange={(e) => change(setDescription)(e.target.value)} placeholder="T.ex. fotlist saknas på ställning, etapp 2" /></div>
    <div><Label htmlFor={`dev-action-${item.id}`}>Åtgärd <span className="font-normal text-muted-foreground">(valfritt)</span></Label><Input id={`dev-action-${item.id}`} className="mt-1" maxLength={2000} value={action} disabled={off} onChange={(e) => change(setAction)(e.target.value)} /></div>
    <div className="grid gap-3 sm:grid-cols-2">
      <div><Label htmlFor={`dev-resp-${item.id}`}>Ansvarig</Label><Input id={`dev-resp-${item.id}`} list={`dev-people-${item.id}`} className="mt-1" maxLength={160} value={responsible} disabled={off} onChange={(e) => change(setResponsible)(e.target.value)} placeholder="Person eller företag" /><datalist id={`dev-people-${item.id}`}>{people.map((p) => <option key={p} value={p} />)}</datalist></div>
      <div><Label htmlFor={`dev-due-${item.id}`}>Klart senast</Label><Input id={`dev-due-${item.id}`} type="date" className="mt-1" value={dueDate} disabled={off} onChange={(e) => change(setDueDate)(e.target.value)} /></div>
    </div>
    <div className="flex flex-wrap items-center gap-3">
      {photo ? <div className="relative"><img src={photo.url} alt={`Bild på avvikelsen ${item.label}`} className="h-20 w-28 rounded-md border border-border object-cover" />{!disabled && <Button type="button" size="icon" variant="outline" className="absolute -right-2 -top-2 h-7 w-7 bg-background" aria-label="Ta bort bilden" disabled={off} onClick={() => { setPhoto(null); setDirty(true); }}><Trash2 className="h-3.5 w-3.5" /></Button>}</div>
        : !disabled && <Button type="button" variant="outline" size="sm" disabled={off} onClick={() => file.current?.click()}><Camera className="h-4 w-4" />Ta foto</Button>}
      <input ref={file} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
      {!disabled && <Button type="button" size="sm" disabled={off || !dirty} onClick={() => void submit()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{existing && !dirty ? "Sparad" : "Spara avvikelse"}</Button>}
    </div>
  </div>;
}

type Suggest = RoundsData["suggest"];
/** Namn att trycka på i stället för att skriva. */
function NameChips({ names, label, disabled, onPick }: { names: string[]; label: string; disabled: boolean; onPick: (name: string) => void }) {
  if (disabled || !names.length) return null;
  return <div className="mt-1.5 flex flex-wrap gap-1.5" aria-label={label}>{names.slice(0, 4).map((n) => <button key={n} type="button" className="max-w-full truncate rounded-full border border-border bg-card px-2.5 py-1 text-xs text-foreground hover:bg-muted" onClick={() => onPick(n)}>{n}</button>)}</div>;
}

function RoundEditor({ projectId, round, deviations, open, suggest, writable }: {
  projectId: string; round: SafetyRound; deviations: SafetyDeviation[]; open: SafetyDeviation[]; suggest: Suggest; writable: boolean;
}) {
  const qc = useQueryClient();
  const { save, sign, removeDraft: remove } = useApi();
  const [items, setItems] = useState<RoundItem[]>(round.items);
  const [date, setDate] = useState(round.date);
  const [responsibleName, setResponsible] = useState(round.responsibleName);
  const [repName, setRep] = useState(round.repName);
  const [participants, setParticipants] = useState<Participant[]>(round.participants);
  const [note, setNote] = useState(round.note);
  const [devs, setDevs] = useState<SafetyDeviation[]>(deviations);
  const [saveState, setSaveState] = useState<"saved" | "pending" | "saving" | "error">("saved");
  const [newLabel, setNewLabel] = useState("");
  const [signName, setSignName] = useState(round.responsibleName);
  const [approved, setApproved] = useState(false);
  const [repConfirmed, setRepConfirmed] = useState(false);
  const [signing, setSigning] = useState(false);
  const [guest, setGuest] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ items, date, responsibleName, repName, participants, note });
  latest.current = { items, date, responsibleName, repName, participants, note };
  const saving = useRef<Promise<void> | null>(null);
  const disabled = !writable || signing;

  async function flush() {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (saving.current) await saving.current;
    setSaveState("saving");
    const s = latest.current;
    const run = save({ data: { projectId, roundId: round.id, ...s } }).then(() => setSaveState("saved")).catch((e) => { setSaveState("error"); throw e; });
    saving.current = run.finally(() => { saving.current = null; });
    await run;
  }
  function touch() {
    setSaveState("pending");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { void flush().catch((e) => toast.error(e instanceof Error ? e.message : "Ronden kunde inte sparas")); }, 900);
  }
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const set = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); touch(); };

  function setStatus(id: string, status: ItemStatus) {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, status } : i)));
    if (status !== "deviation") setDevs((d) => d.filter((x) => x.itemId !== id));
    touch();
  }
  function allOk(category: string) { setItems((list) => list.map((i) => (i.category === category && i.status === "" ? { ...i, status: "ok" } : i))); touch(); }
  function addItem() {
    const label = newLabel.trim(); if (label.length < 2) return;
    setItems((list) => [...list, { id: customItemId(crypto.randomUUID()), category: OTHER_CATEGORY, label, status: "" }]);
    setNewLabel(""); touch();
  }
  const progress = roundProgress(items);
  const blockers = signBlockers({ items, deviationItemIds: devs.map((d) => d.itemId), responsibleName });
  const people = suggest.participants;
  const personNames = useMemo(() => suggest.everyone.map((p) => p.company ? `${p.name}, ${p.company}` : p.name), [suggest]);
  const peopleSuggest = useMemo(() => [...new Set([...suggest.responsible, ...suggest.rep, ...suggest.everyone.map((p) => p.name), ...participants.map((p) => p.name)])], [suggest, participants]);

  function toggleParticipant(p: Participant, on: boolean) {
    setParticipants((list) => on ? [...list.filter((x) => x.name !== p.name), p] : list.filter((x) => x.name !== p.name));
    touch();
  }
  function addGuest() {
    const name = guest.trim(); if (!name || participants.some((p) => p.name === name)) { setGuest(""); return; }
    const known = suggest.everyone.find((p) => p.name === name);
    setParticipants((l) => [...l, { name, company: known?.company ?? "", role: "" }]); setGuest(""); touch();
  }
  function pickResponsible(name: string) { if (!signName || signName === responsibleName) setSignName(name); set(setResponsible)(name); }

  async function onSign() {
    if (!approved) { toast.error("Bocka i att du godkänner protokollet"); return; }
    setSigning(true);
    try {
      await flush();
      await sign({ data: { projectId, roundId: round.id, name: signName, approved: true, repConfirmed } });
      await Promise.all([qc.invalidateQueries({ queryKey: ["safety-rounds", projectId] }), qc.invalidateQueries({ queryKey: ["diary", projectId] })]);
      toast.success("Protokollet är godkänt och finns nu även i Entreprenaddagboken");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Protokollet kunde inte godkännas"); } finally { setSigning(false); }
  }
  async function onDelete() {
    if (!(await askConfirm({ title: "Ta bort utkastet?", description: "Checklistan och avvikelserna i den här ronden försvinner. Godkända protokoll påverkas inte.", confirmLabel: "Ta bort utkastet", cancelLabel: "Behåll" }))) return;
    try { if (timer.current) clearTimeout(timer.current); await remove({ data: { projectId, roundId: round.id } }); await qc.invalidateQueries({ queryKey: ["safety-rounds", projectId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Utkastet kunde inte tas bort"); }
  }

  return <div className="mt-4">
    <div className="sticky top-[calc(var(--app-header-offset,0px)_+_var(--round-tabs-offset,2.75rem)_+_var(--app-safe-top,0px))] z-20 -mx-4 border-b border-border bg-background/95 px-4 py-3 backdrop-blur">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold">Skyddsrond nr {round.roundNo} · {progress.done} av {progress.total} punkter</span>
        <span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{saveState === "saving" ? "Sparar…" : saveState === "pending" ? "Osparat" : saveState === "error" ? "Kunde inte spara" : "Sparat"}</span>
      </div>
      <Progress value={progress.percent} className="mt-2 h-2" aria-label="Genomgångna punkter" />
      <p className="mt-1.5 text-xs text-muted-foreground"><span className="text-success">{progress.ok} OK</span> · <span className="text-destructive">{progress.deviations} avvikelser</span> · {progress.na} ej aktuella</p>
    </div>

    <OpenDeviations projectId={projectId} items={open} writable={writable} />

    <section className="mt-4 grid gap-2 sm:grid-cols-3 sm:gap-3" aria-label="Uppgifter om ronden">
      <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-2 sm:block"><Label htmlFor="round-date" className="text-xs">Datum</Label><Input id="round-date" type="date" className="min-w-0 sm:mt-1" min={localDate(new Date().toISOString())} max={localDate(new Date().toISOString())} value={date} disabled={disabled} onChange={(e) => { const value = e.target.value; if (value !== localDate(new Date().toISOString())) return; set(setDate)(value); }} /></div>
      <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-2 sm:block"><Label htmlFor="round-resp" className="text-xs">Ansvarig (BAS-U)</Label><div className="min-w-0"><Input id="round-resp" list="round-people" className="sm:mt-1" maxLength={120} value={responsibleName} disabled={disabled} onChange={(e) => { set(setResponsible)(e.target.value); if (!signName || signName === responsibleName) setSignName(e.target.value); }} /><NameChips label="Förslag på ansvarig" names={suggest.responsible.filter((n) => n !== responsibleName)} disabled={disabled} onPick={pickResponsible} /></div></div>
      <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-2 sm:block"><Label htmlFor="round-rep" className="text-xs">Skyddsombud</Label><div className="min-w-0"><Input id="round-rep" list="round-people" className="sm:mt-1" maxLength={120} value={repName} disabled={disabled} onChange={(e) => set(setRep)(e.target.value)} placeholder="Namn" /><NameChips label="Förslag på skyddsombud" names={suggest.rep.filter((n) => n !== repName)} disabled={disabled} onPick={set(setRep)} /></div></div>
      <datalist id="round-people">{peopleSuggest.map((p) => <option key={p} value={p} />)}</datalist>
    </section>

    <details className="mt-3 rounded-md border border-border p-3" open={participants.length === 0 && people.length > 0 ? true : undefined}>
      <summary className="cursor-pointer text-sm font-medium">Deltagare ({participants.length})</summary>
      <div className="mt-3 space-y-2">
        {people.map((p) => { const id = `part-${p.name}`; const on = participants.some((x) => x.name === p.name); return <div key={id} className="flex items-center gap-3"><Checkbox id={id} className="h-5 w-5" checked={on} disabled={disabled} onCheckedChange={(v) => toggleParticipant(p, v === true)} /><Label htmlFor={id} className="font-normal">{p.name}{(p.role || p.company) && <span className="text-muted-foreground"> · {[p.role, p.company].filter(Boolean).join(" · ")}</span>}</Label></div>; })}
        {participants.filter((x) => !people.some((p) => p.name === x.name)).map((x) => <div key={x.name} className="flex items-center gap-3"><Checkbox className="h-5 w-5" checked disabled={disabled} aria-label={`Ta bort ${x.name}`} onCheckedChange={() => { setParticipants((l) => l.filter((y) => y.name !== x.name)); touch(); }} /><span className="text-sm">{x.name}</span></div>)}
        {!disabled && <div className="flex gap-2 pt-1"><Input aria-label="Lägg till deltagare" list="round-people" placeholder="Lägg till deltagare, t.ex. UE-arbetsledare" value={guest} maxLength={120} onChange={(e) => setGuest(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addGuest(); } }} /><Button type="button" variant="outline" size="icon" aria-label="Lägg till deltagare" onClick={addGuest}><Plus className="h-4 w-4" /></Button></div>}
        {!people.length && <p className="text-xs text-muted-foreground">Börja skriva ett namn så föreslås personer i projektet.</p>}
      </div>
    </details>

    {groupItems(items).map((group) => {
      const left = group.items.filter((i) => i.status === "").length;
      return <section key={group.category} className="mt-6" aria-label={group.category}>
        <div className="-mx-4 flex min-h-11 items-center justify-between gap-2 border-y border-border bg-muted px-4 py-1.5">
          <h2 className="min-w-0 truncate text-sm font-semibold">{group.category} <span className="font-normal text-muted-foreground">{group.items.length - left}/{group.items.length}</span></h2>
          {!disabled && left > 0 && <Button type="button" variant="ghost" size="sm" className="shrink-0 text-xs" onClick={() => allOk(group.category)}><Check className="h-3.5 w-3.5" />Resten OK</Button>}
        </div>
        <ul className="divide-y divide-border">
          {group.items.map((item) => <li key={item.id} className="py-3">
            <p className={`text-sm ${item.status ? "" : "font-medium"}`}>{item.label}</p>
            <div role="radiogroup" aria-label={item.label} className="mt-2 grid grid-cols-3 gap-2">
              {STATUS.map((s) => { const on = item.status === s.value; const Icon = s.icon; return <button key={s.value} type="button" role="radio" aria-checked={on} disabled={disabled}
                onClick={() => setStatus(item.id, on ? "" : s.value)}
                className={`flex h-11 items-center justify-center gap-1.5 rounded-md border text-sm font-medium transition-colors active:scale-[0.98] disabled:opacity-60 ${on ? s.on : "border-border bg-card text-muted-foreground hover:bg-muted"}`}><Icon className="h-4 w-4" />{s.label}</button>; })}
            </div>
            {item.status === "deviation" && <DeviationForm key={`${item.id}-${devs.find((d) => d.itemId === item.id)?.id ?? "new"}`} projectId={projectId} round={round} item={item} existing={devs.find((d) => d.itemId === item.id)} people={personNames} disabled={disabled} beforeSave={flush} onSaved={(d) => setDevs((list) => [...list.filter((x) => x.itemId !== d.itemId), d])} />}
          </li>)}
        </ul>
      </section>;
    })}

    {!disabled && <div className="mt-4 flex gap-2"><Input aria-label="Ny punkt för den här ronden" placeholder="Lägg till punkt för den här ronden" maxLength={160} value={newLabel} onChange={(e) => setNewLabel(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addItem(); } }} /><Button type="button" variant="outline" onClick={addItem}><Plus className="h-4 w-4" />Lägg till</Button></div>}

    <div className="mt-6"><Label htmlFor="round-note">Övrigt <span className="font-normal text-muted-foreground">(valfritt)</span></Label><Textarea id="round-note" rows={2} className="mt-1" maxLength={4000} value={note} disabled={disabled} onChange={(e) => set(setNote)(e.target.value)} /></div>

    <section className="mt-8 rounded-lg border border-border bg-card p-4" aria-label="Godkänn protokollet">
      <h2 className="flex items-center gap-2 text-base font-semibold"><ShieldCheck className="h-5 w-5 text-primary" />Godkänn protokollet</h2>
      {blockers.length > 0 ? <ul className="mt-3 space-y-1 text-sm text-muted-foreground">{blockers.map((b) => <li key={b} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-warning" />{b}</li>)}</ul> : <>
        <div className="mt-3"><Label htmlFor="sign-name">Ditt namn</Label><Input id="sign-name" className="mt-1" maxLength={120} value={signName} disabled={disabled} onChange={(e) => setSignName(e.target.value)} /></div>
        <div className="mt-4 flex items-start gap-3"><Checkbox id="sign-approve" className="mt-0.5 h-6 w-6 rounded-md" checked={approved} disabled={disabled} onCheckedChange={(v) => setApproved(v === true)} /><Label htmlFor="sign-approve" className="font-normal leading-snug">Jag har gått skyddsronden och godkänner protokollet. Mitt namn, mitt konto och tidpunkten sparas.</Label></div>
        <div className="mt-3 flex items-start gap-3"><Checkbox id="sign-rep" className="mt-0.5 h-6 w-6 rounded-md" checked={repConfirmed} disabled={disabled || !repName.trim()} onCheckedChange={(v) => setRepConfirmed(v === true)} /><Label htmlFor="sign-rep" className="font-normal leading-snug">{repName.trim() ? `Skyddsombudet ${repName.trim()} har deltagit och tagit del av protokollet` : "Skyddsombudet har deltagit (fyll i skyddsombud ovan)"}</Label></div>
      </>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button className="h-11" disabled={disabled || blockers.length > 0 || !approved || signName.trim().length < 2} onClick={() => void onSign()}>{signing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}Godkänn och skapa protokoll</Button>
        {writable && <Button variant="ghost" size="sm" className="text-muted-foreground" disabled={signing} onClick={() => void onDelete()}><Trash2 className="h-4 w-4" />Ta bort utkast</Button>}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Efter godkännandet låses protokollet. Avvikelser kan fortfarande bockas av som åtgärdade.</p>
    </section>
  </div>;
}

export function SafetyRoundView({ projectId, api }: { projectId: string; api: SafetyRoundApi }) {
  return <ApiContext.Provider value={api}><SafetyRoundPage id={projectId} /></ApiContext.Provider>;
}

function SafetyRoundPage({ id }: { id: string }) {
  const mode = useAppMode();
  const qc = useQueryClient();
  const { load, start } = useApi();
  const [page, setPage] = useState(0);
  const [starting, setStarting] = useState(false);
  const pdf = usePdf();
  const { data, isLoading, error } = useQuery({ queryKey: ["safety-rounds", id, page], queryFn: () => load({ data: { projectId: id, page } }) });

  if (isLoading) return <p className="text-sm text-muted-foreground">Laddar skyddsronden…</p>;
  if (error) return <p role="alert" className="text-sm text-destructive">Skyddsronden kunde inte öppnas. Kontrollera att du har behörighet till ett byggprojekt.</p>;
  if (!data) return null;

  if (!data.readable && mode.native) return <AppAddonLocked title="Skyddsrond">
    <Button type="button" className="h-11 gap-1.5"><ClipboardCheck className="h-4 w-4" />Starta skyddsrond</Button>
    {groupItems(data.template).map((group) => <section key={group.category} className="mt-6">
      <h2 className="text-sm font-semibold">{group.category}</h2>
      <ul className="mt-2 divide-y divide-border border-y border-border">{group.items.map((item) => <li key={item.id} className="py-3">
        <p className="text-sm">{item.label}</p>
        <div className="mt-2 grid grid-cols-3 gap-2">{["OK", "Avvikelse", "Ej aktuellt"].map((label) => <button key={label} type="button" className="h-10 rounded-md border text-xs font-medium">{label}</button>)}</div>
      </li>)}</ul>
    </section>)}
    <section className="mt-8 border-t border-border pt-4"><h2 className="text-sm font-semibold">Godkända protokoll</h2><p className="mt-3 text-sm">Inga godkända skyddsronder ännu</p></section>
  </AppAddonLocked>;

  if (!data.readable) return <section className="max-w-3xl pb-8">
    <p className="text-xs font-medium text-muted-foreground">Valfritt tillägg</p>
    <h1 className="mt-1 text-xl font-semibold">Skyddsrond</h1>
    <p className="mt-2 text-sm text-muted-foreground">Gå skyddsronden i mobilen: bocka av {data.template.length} punkter, fotografera brister och godkänn ett PDF-protokoll med Byggliggarens logga.</p>
    <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-card text-sm text-muted-foreground">{["Checklista med OK, avvikelse och ej aktuellt", "Avvikelser med ansvarig, datum och foto", "Godkännande med namn och tidpunkt", "Påminnelse till BAS-U och skyddsombud"].map((l) => <li key={l} className="flex items-center justify-between gap-2 px-4 py-3"><span>{l}</span><Lock className="h-3.5 w-3.5" aria-label="Ingår i tillägget" /></li>)}</ul>
    {mode.native ? <p className="mt-4 text-sm text-muted-foreground">{APP_WEB_MANAGED_TEXT}</p> : mode.ready && (data.editor ? <Button asChild className="mt-5 h-11"><Link to="/projects/$id/dokument" params={{ id }}>Se tillägget Arbetsmiljö &amp; Entreprenaddagbok</Link></Button> : <p className="mt-4 text-sm text-muted-foreground">Tillägget aktiveras av projektets ägare eller administratör.</p>)}
  </section>;

  const s = data.settings;
  async function onStart() {
    setStarting(true);
    try { await start({ data: { projectId: id } }); await qc.invalidateQueries({ queryKey: ["safety-rounds", id] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Skyddsronden kunde inte startas"); } finally { setStarting(false); }
  }

  return <div className="max-w-3xl pb-8">
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0"><h1 className="text-xl font-semibold">Skyddsrond</h1>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><BellRing className="h-3.5 w-3.5 shrink-0" />{s.reminderEnabled ? `Påminnelse: ${intervalLabel(s.intervalDays).toLowerCase()}, ${WEEKDAYS[s.weekday]?.toLowerCase()} kl. ${s.time}` : "Ingen påminnelse inställd"}{data.lastSigned ? ` · senaste rond ${data.lastSigned}` : ""}</p></div>
      {data.editor && <Button asChild variant="outline" size="sm" className="shrink-0"><Link to="/projects/$id/skyddsrond-installningar" params={{ id }}><Settings className="h-4 w-4" />Inställningar</Link></Button>}
    </header>
    {data.daysLeft != null && <p className="mt-4 border-l-2 border-warning pl-3 text-sm text-muted-foreground">Tillägget eller projektet är avslutat. Protokollen kan laddas ner i {data.daysLeft} dagar till.</p>}

    {data.draft ? <RoundEditor key={data.draft.id} projectId={id} round={data.draft} deviations={data.draftDeviations} open={data.open} suggest={data.suggest} writable={data.writable} />
      : <>
        {data.writable && <div className="mt-5 rounded-lg border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">{data.template.length} punkter i {groupItems(data.template).length} områden. Bocka av i mobilen medan ni går runt – det sparas medan du går.</p>
          <Button className="mt-3 h-11 w-full sm:w-auto" disabled={starting} onClick={() => void onStart()}>{starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}Starta skyddsrond</Button>
        </div>}
        <OpenDeviations projectId={id} items={data.open} writable={data.writable} />
      </>}

    <section className="mt-8 border-t border-border pt-4">
      <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Godkända protokoll</h2><div className="flex items-center gap-1"><Button variant="ghost" size="icon" aria-label="Nyare protokoll" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}><ChevronLeft className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label="Äldre protokoll" disabled={!data.hasMore} onClick={() => setPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button></div></div>
      <ul className="divide-y divide-border">{data.history.map((r) => <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
        <div className="min-w-0 text-sm"><p className="font-medium">Nr {r.roundNo} · {r.date}</p><p className="truncate text-xs text-muted-foreground">{r.deviations ? `${r.deviations} avvikelser` : "Inga avvikelser"} · godkänd av {r.signedName}</p></div>
        <PdfButton projectId={id} round={r} pdf={pdf} />
      </li>)}</ul>
      {!data.history.length && <p className="mt-3 text-sm text-muted-foreground">Inga godkända skyddsronder ännu</p>}
    </section>
    <p className="mt-6 text-xs leading-relaxed text-muted-foreground">{SAFETY_ROUND_DISCLAIMER}</p>
  </div>;
}
