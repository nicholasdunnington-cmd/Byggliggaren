import { randomUuid } from "@/lib/random-uuid";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BellRing, ChevronLeft, ListChecks, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { loadSafetyRounds, saveSafetySettings } from "@/lib/safety-round.functions";
import { DEFAULT_ITEMS, INTERVALS, MAX_CUSTOM_ITEMS, OTHER_CATEGORY, SAFETY_TIME_OPTIONS, WEEKDAYS, customItemId, groupItems, type SafetySettings } from "@/lib/safety-round";

export const Route = createFileRoute("/projects/$id/skyddsrond-installningar")({
  head: () => ({ meta: [
    { title: "Inställningar för skyddsrond | Byggliggaren" },
    { name: "description", content: "Välj påminnelse, intervall, mottagare och checklistans punkter för projektets skyddsrond." },
    { property: "og:title", content: "Inställningar för skyddsrond | Byggliggaren" },
    { property: "og:description", content: "Påminnelse till BAS-U och skyddsombud och projektets egen checklista." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: SafetyRoundSettingsPage,
});

function Row({ id, label, hint, checked, onChange, disabled }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled: boolean }) {
  return <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
    <Label htmlFor={id} className="min-w-0 font-normal"><span className="block text-sm font-medium">{label}</span>{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</Label>
    <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
  </div>;
}

function SafetyRoundSettingsPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const load = useServerFn(loadSafetyRounds);
  const save = useServerFn(saveSafetySettings);
  const { data, isLoading, error } = useQuery({ queryKey: ["safety-round-settings", id], queryFn: () => load({ data: { projectId: id, page: 0 } }) });
  const [s, setS] = useState<SafetySettings | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [newItem, setNewItem] = useState("");
  useEffect(() => { if (data && !dirty) setS(data.settings); }, [data, dirty]);

  if (isLoading || (!s && !error)) return <p className="text-sm text-muted-foreground">Laddar inställningarna…</p>;
  if (error || !data || !s) return <p role="alert" className="text-sm text-destructive">Inställningarna kunde inte öppnas.</p>;
  const off = !data.writable || busy;
  const patch = (p: Partial<SafetySettings>) => { setS({ ...s, ...p }); setDirty(true); };
  const basU = data.people.filter((p) => p.tags.includes("BAS-U"));
  const reps = data.people.filter((p) => p.tags.includes("Skyddsombud"));
  const names = (list: typeof basU) => list.length ? list.map((p) => p.name).join(", ") + (list.some((p) => !p.hasEmail) ? " (någon saknar e-post)" : "") : "Ingen taggad ännu";

  function addEmail() {
    const v = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { toast.error("Skriv en giltig e-postadress"); return; }
    if (s!.extraEmails.includes(v)) { setEmail(""); return; }
    if (s!.extraEmails.length >= 5) { toast.error("Högst fem extra adresser"); return; }
    patch({ extraEmails: [...s!.extraEmails, v] }); setEmail("");
  }
  function addItem() {
    const label = newItem.trim(); if (label.length < 2) return;
    if (s!.customItems.length >= MAX_CUSTOM_ITEMS) { toast.error(`Högst ${MAX_CUSTOM_ITEMS} egna punkter`); return; }
    patch({ customItems: [...s!.customItems, { id: customItemId(randomUuid()), category: OTHER_CATEGORY, label }] }); setNewItem("");
  }
  async function onSave() {
    setBusy(true);
    try {
      await save({ data: { projectId: id, ...s! } });
      setDirty(false);
      await Promise.all([qc.invalidateQueries({ queryKey: ["safety-round-settings", id] }), qc.invalidateQueries({ queryKey: ["safety-rounds", id] })]);
      toast.success(s!.reminderEnabled ? `Påminnelsen går ut ${WEEKDAYS[s!.weekday]?.toLowerCase()}ar kl. ${s!.time}` : "Inställningarna är sparade");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Inställningarna kunde inte sparas"); } finally { setBusy(false); }
  }
  const hidden = new Set(s.hiddenItems);

  return <div className="max-w-2xl space-y-6 pb-24">
    <Button asChild variant="ghost" size="sm" className="-ml-2"><Link to="/projects/$id/skyddsrond" params={{ id }}><ChevronLeft className="h-4 w-4" />Till skyddsronden</Link></Button>
    {!data.writable && <p className="border-l-2 border-warning pl-3 text-sm text-muted-foreground">{data.editor ? "Inställningarna kan ändras när tillägget Arbetsmiljö & Entreprenaddagbok är aktivt." : "Bara projektets ägare och administratörer kan ändra inställningarna."}</p>}

    <section className="rounded-md border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground"><BellRing className="h-4 w-4" />Påminnelse om skyddsrond</h2>
      <div className="divide-y divide-border">
        <Row id="sr-enabled" label={s.reminderEnabled ? "På" : "Av"} hint="Avstängd från start. Ingen påminnelse går ut förrän du slår på den." checked={s.reminderEnabled} onChange={(v) => patch({ reminderEnabled: v })} disabled={off} />
        {s.reminderEnabled && <>
          <div className="grid gap-3 py-3 sm:grid-cols-3">
            <div><Label>Intervall</Label><Select value={String(s.intervalDays)} onValueChange={(v) => patch({ intervalDays: Number(v) as 7 | 14 | 28 })} disabled={off}><SelectTrigger aria-label="Intervall" className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{INTERVALS.map((i) => <SelectItem key={i.days} value={String(i.days)}>{i.label}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Dag</Label><Select value={String(s.weekday)} onValueChange={(v) => patch({ weekday: Number(v) })} disabled={off}><SelectTrigger aria-label="Veckodag" className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{WEEKDAYS.map((d, i) => <SelectItem key={d} value={String(i)}>{d}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Tid</Label><Select value={s.time} onValueChange={(v) => patch({ time: v })} disabled={off}><SelectTrigger aria-label="Tid" className="mt-1"><SelectValue /></SelectTrigger><SelectContent className="max-h-64">{SAFETY_TIME_OPTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <Row id="sr-email" label="Mejl" hint="Mejl med länk som startar ronden i mobilen" checked={s.notifyEmail} onChange={(v) => patch({ notifyEmail: v })} disabled={off} />
          <Row id="sr-app" label="Notis i appen" hint="Visas vid klockan uppe till höger för den som har ett konto i projektet" checked={s.notifyApp} onChange={(v) => patch({ notifyApp: v })} disabled={off} />
          <div className="py-3">
            <p className="text-sm font-medium">Mottagare</p>
            {([["sr-to-bas", "BAS-U", names(basU), "toBasU"], ["sr-to-rep", "Skyddsombud", names(reps), "toRep"], ["sr-to-admin", "Projektets ägare och administratörer", "Den som administrerar projektet", "toAdmins"]] as const).map(([fid, label, hint, key]) =>
              <div key={fid} className="mt-3 flex items-start gap-3"><Checkbox id={fid} className="mt-0.5 h-5 w-5" checked={s[key]} disabled={off} onCheckedChange={(v) => patch({ [key]: v === true } as Partial<SafetySettings>)} /><Label htmlFor={fid} className="font-normal"><span className="block text-sm">{label}</span><span className="block text-xs text-muted-foreground">{hint}</span></Label></div>)}
            <p className="mt-3 text-xs text-muted-foreground">BAS-U och skyddsombud väljs med rolltaggen under <Link to="/projects/$id/team" params={{ id }} className="underline">Personer &amp; företag</Link>. De får mejl till sin sparade e-post.</p>
            <div className="mt-4"><Label htmlFor="sr-extra">Fler mottagare <span className="font-normal text-muted-foreground">(t.ex. ISO-samordnare)</span></Label>
              <div className="mt-1 flex gap-2"><Input id="sr-extra" type="email" inputMode="email" value={email} disabled={off} maxLength={200} placeholder="namn@foretag.se" onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addEmail(); } }} /><Button type="button" variant="outline" disabled={off} onClick={addEmail}><Plus className="h-4 w-4" />Lägg till</Button></div>
              {s.extraEmails.length > 0 && <ul className="mt-2 space-y-1">{s.extraEmails.map((e) => <li key={e} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{e}</span><Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Ta bort ${e}`} disabled={off} onClick={() => patch({ extraEmails: s.extraEmails.filter((x) => x !== e) })}><Trash2 className="h-3.5 w-3.5" /></Button></li>)}</ul>}
            </div>
          </div>
          <p className="pt-3 text-xs text-muted-foreground">Svensk tid. Påminnelsen hoppas över om dagens rond redan är godkänd och går bara ut under projektets period.</p>
        </>}
      </div>
    </section>

    <section className="rounded-md border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground"><ListChecks className="h-4 w-4" />Projektets checklista</h2>
      <p className="mt-1 text-sm text-muted-foreground">Stäng av punkter som inte gäller projektet och lägg till egna. Ändringen gäller nästa rond du startar.</p>
      {groupItems(DEFAULT_ITEMS).map((g) => <div key={g.category} className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.category}</p>
        <div className="divide-y divide-border">{g.items.map((i) => <Row key={i.id} id={`sr-item-${i.id}`} label={i.label} checked={!hidden.has(i.id)} disabled={off} onChange={(on) => patch({ hiddenItems: on ? s.hiddenItems.filter((x) => x !== i.id) : [...s.hiddenItems, i.id] })} />)}</div>
      </div>)}
      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{OTHER_CATEGORY}</p>
        <ul className="divide-y divide-border">{s.customItems.map((i) => <li key={i.id} className="flex items-center justify-between gap-2 py-2 text-sm"><span className="min-w-0">{i.label}</span><Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`Ta bort ${i.label}`} disabled={off} onClick={() => patch({ customItems: s.customItems.filter((x) => x.id !== i.id) })}><Trash2 className="h-3.5 w-3.5" /></Button></li>)}</ul>
        <div className="mt-2 flex gap-2"><Input aria-label="Ny egen punkt" placeholder="T.ex. Schakt är slänt eller spontat" maxLength={160} value={newItem} disabled={off} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addItem(); } }} /><Button type="button" variant="outline" disabled={off} onClick={addItem}><Plus className="h-4 w-4" />Lägg till</Button></div>
      </div>
    </section>

    {data.writable && <div className="sticky bottom-4 flex items-center gap-3 rounded-md border border-border bg-background/95 p-3 shadow-md backdrop-blur">
      <Button className="h-11" disabled={busy || !dirty} onClick={() => void onSave()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Spara inställningar</Button>
      <span className="text-xs text-muted-foreground">{dirty ? "Osparade ändringar" : "Allt är sparat"}</span>
    </div>}
  </div>;
}
