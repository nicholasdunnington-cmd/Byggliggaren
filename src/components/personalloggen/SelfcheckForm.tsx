import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Loader2, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelfcheckHelp } from "./SelfcheckHelp";
import { quickTemperatures } from "@/lib/selfcheck-quick-values";
import { Progress } from "@/components/ui/progress";
import {
  SELFCHECK_ACTIONS, SELFCHECK_SECTION_TITLE, buildEntries, dayStatus, formatTemp, latestLog, limitLabel, parseTemp, tempOk,
  type SelfcheckDraft, type SelfcheckEntry, type SelfcheckFrequency, type SelfcheckLog, type SelfcheckPoint,
} from "@/lib/selfcheck";

type Draft = SelfcheckDraft & { neg?: boolean; open?: boolean; manual?: boolean };
const ORDER: SelfcheckFrequency[] = ["daily", "weekly", "monthly", "as_needed"];

function signedTime(iso: string) {
  return new Date(iso).toLocaleString("sv-SE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
}
function withSign(p: SelfcheckPoint, d: Draft): Draft {
  const raw = d.value?.trim() ?? "";
  if (p.kind !== "temp" || !raw || /^[+\-−]/.test(raw)) return d;
  return { ...d, value: (d.neg ?? defaultNeg(p)) ? `-${raw}` : raw };
}
function defaultNeg(p: SelfcheckPoint) { return p.max_temp != null && p.max_temp < 0; }

/** Dagens kontroller: fyll i, och signera allt ifyllt med ett klick. */
export function SelfcheckForm({ points, logs, date, signerName, canSign, onSign }: {
  points: SelfcheckPoint[];
  logs: SelfcheckLog[];
  date: string;
  signerName: string;
  canSign: boolean;
  onSign: (entries: SelfcheckEntry[]) => Promise<void>;
}) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setDrafts({}); setError(null); }, [date]);

  const prepared = useMemo(() => {
    const out: Record<string, Draft> = {};
    for (const p of points) { const d = drafts[p.id]; if (d) out[p.id] = withSign(p, d); }
    return out;
  }, [points, drafts]);
  const built = useMemo(() => buildEntries(points, prepared), [points, prepared]);
  const status = dayStatus(points, logs, date);
  const filled = points.filter((p) => {
    const d = prepared[p.id];
    return d && (p.kind === "temp" ? Boolean(d.value?.trim()) : Boolean(d.done || d.notOk));
  }).length;

  function patch(id: string, next: Partial<Draft>) {
    setError(null);
    setDrafts((all) => ({ ...all, [id]: { ...all[id], ...next } }));
  }
  async function sign() {
    if (built.error) { setError(built.error); return; }
    if (!built.entries.length) return;
    setBusy(true);
    try { await onSign(built.entries); setDrafts({}); } catch (e) { setError(e instanceof Error ? e.message : "Kunde inte spara. Försök igen."); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-5 pb-24">
      {status.total > 0 && (
        <div className="space-y-2" aria-live="polite">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className={status.status === "complete" && !status.deviations ? "inline-flex items-center gap-1.5 font-medium text-success" : "text-muted-foreground"}>
              {status.status === "complete" ? <><Check className="h-4 w-4" aria-hidden="true" />Dagens kontroller signerade</> : `${status.total - status.done} dagliga kontroller kvar`}
            </span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{status.done}/{status.total}</span>
          </div>
          <Progress aria-label="Signerade dagliga kontroller" value={status.done / status.total * 100} className="h-1.5 motion-reduce:[&>div]:transition-none" />
          {status.deviations > 0 && <p className="flex items-center gap-1.5 text-xs text-destructive"><AlertTriangle className="h-3.5 w-3.5" />{status.deviations} {status.deviations === 1 ? "avvikelse dokumenterad" : "avvikelser dokumenterade"}</p>}
        </div>
      )}
      {ORDER.map((freq) => {
        const rows = points.filter((p) => p.frequency === freq);
        if (!rows.length) return null;
        return (
          <section key={freq} aria-label={SELFCHECK_SECTION_TITLE[freq]}>
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{SELFCHECK_SECTION_TITLE[freq]}</h3>
            <ul className="divide-y divide-border rounded-lg border border-border bg-card">
              {rows.map((p) => {
                const log = latestLog(p, logs, date);
                const d = drafts[p.id] ?? {};
                const pd = prepared[p.id] ?? {};
                const editing = !log || d.open;
                const parsed = p.kind === "temp" && pd.value?.trim() ? parseTemp(pd.value) : null;
                const deviation = p.kind === "temp" ? parsed != null && !tempOk(parsed, p.min_temp, p.max_temp) : Boolean(d.notOk);
                const neg = d.neg ?? defaultNeg(p);
                const quick = quickTemperatures(p);
                const manual = d.manual || quick.length === 0;
                return (
                  <li key={p.id} className={"p-3 transition-colors motion-reduce:transition-none " + (log && !editing ? log.ok ? "bg-success/5" : "bg-destructive/5" : "")} data-testid={`selfcheck-${p.name}`}>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-0.5 text-sm font-medium">
                          <span className="break-words">{p.name}</span>
                          <SelfcheckHelp helpKey={p.help_key} name={p.name} />
                        </p>
                        {p.kind === "temp" && limitLabel(p.min_temp, p.max_temp) && (
                          <p className="text-xs text-muted-foreground">{limitLabel(p.min_temp, p.max_temp)}</p>
                        )}
                      </div>
                      {canSign && editing && p.kind === "check" && (
                        <Button type="button" size="sm" variant={d.done ? "default" : "outline"} aria-pressed={Boolean(d.done)} className="h-10 shrink-0 gap-1.5"
                          onClick={() => patch(p.id, { done: !d.done, notOk: false })}>
                          <Check className="h-4 w-4" />Klart
                        </Button>
                      )}
                      {canSign && !editing && (
                        <Button type="button" size="sm" variant="ghost" className="shrink-0 text-xs text-muted-foreground" onClick={() => patch(p.id, { open: true })}>
                          {p.kind === "temp" ? "Mät igen" : "Gör om"}
                        </Button>
                      )}
                    </div>
                    {canSign && editing && p.kind === "temp" && (
                      <div className="mt-2.5 space-y-2">
                        <p className="text-xs text-muted-foreground">Uppmätt temperatur</p>
                        {quick.length > 0 && <div className="grid grid-cols-4 gap-1.5">
                          {quick.map((value) => <Button key={value} type="button" variant={parsed === value && !manual ? "default" : "outline"} aria-label={`${p.name}: ${formatTemp(value)}`} aria-pressed={parsed === value && !manual} className="h-10 px-1 text-sm tabular-nums" onClick={() => patch(p.id, { value: String(value), neg: value < 0, manual: false, action: "" })}>{formatTemp(value).replace(" °C", "°")}</Button>)}
                          <Button type="button" variant={manual ? "secondary" : "outline"} className="h-10 px-1 text-sm" aria-label={`Annan temperatur ${p.name}`} aria-pressed={Boolean(manual)} onClick={() => patch(p.id, { manual: true })}>Annat</Button>
                        </div>}
                        {manual && <div className="flex items-center gap-2">
                          <Button type="button" variant="outline" size="icon" aria-label={neg ? "Minusgrader – tryck för plusgrader" : "Plusgrader – tryck för minusgrader"} onClick={() => patch(p.id, { neg: !neg })}>{neg ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</Button>
                          <Input autoFocus={Boolean(d.manual)} aria-label={`Temperatur ${p.name}`} inputMode="decimal" placeholder="°C" value={d.value ?? ""} onChange={(e) => patch(p.id, { value: e.target.value })} className={"h-10 w-28 text-right " + (deviation ? "border-destructive text-destructive" : "")} />
                        </div>}
                        {parsed != null && <p className={"flex items-center gap-1.5 text-xs " + (deviation ? "text-destructive" : "text-success")}>
                          {deviation ? <AlertTriangle className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}{formatTemp(parsed)} · Ej signerat
                        </p>}
                      </div>
                    )}
                    {log && (
                      <p className={"mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs " + (log.ok ? "text-success" : "text-destructive")}>
                        {log.ok ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span className="font-medium">{log.value != null ? formatTemp(log.value) : log.ok ? "Klart" : "Inte okej"}</span>
                        <span className="text-muted-foreground">· {log.signed_by_name}, {signedTime(log.signed_at)}</span>
                        {!log.ok && log.action && <span className="basis-full text-muted-foreground">Åtgärd: {log.action}</span>}
                      </p>
                    )}
                    {canSign && editing && p.kind === "check" && !d.notOk && (
                      <button type="button" className="mt-1 text-xs text-muted-foreground underline-offset-2 hover:underline" onClick={() => patch(p.id, { notOk: true, done: false })}>Något var inte okej</button>
                    )}
                    {canSign && editing && deviation && (
                      <div className="mt-2 rounded-md bg-destructive/5 p-2.5">
                        <p className="text-xs font-medium text-destructive">{p.kind === "temp" ? "Utanför gränsvärdet." : "Avvikelse."} Vad gjorde ni?</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {SELFCHECK_ACTIONS.map((a) => (
                            <button key={a} type="button" aria-pressed={d.action === a} onClick={() => patch(p.id, { action: a })}
                              className={"rounded-full border px-2.5 py-1 text-xs " + (d.action === a ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background")}>{a}</button>
                          ))}
                        </div>
                        <Input aria-label={`Åtgärd ${p.name}`} value={d.action ?? ""} onChange={(e) => patch(p.id, { action: e.target.value })} placeholder="Eller skriv själv" maxLength={500} className="mt-2 h-9" />
                        {p.kind === "check" && <button type="button" className="mt-1.5 text-xs text-muted-foreground underline-offset-2 hover:underline" onClick={() => patch(p.id, { notOk: false, action: "" })}>Ångra</button>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {canSign && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 py-3 no-print">
          <div className="mx-auto max-w-3xl">
            {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
            <Button type="button" className="h-11 w-full gap-2" disabled={busy || filled === 0} onClick={sign}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {filled === 0 ? "Fyll i en kontroll för att signera" : `Signera ${filled} ${filled === 1 ? "kontroll" : "kontroller"} som ${signerName}`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
