import { useMemo, useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { deliverFile } from "@/lib/app-share";
import { Download, Moon, AlertTriangle } from "lucide-react";
import { loadAttendance } from "@/lib/attendance-data";
import { Switch } from "@/components/ui/switch";
import { parseObSettings, intervalsFromPairs, buildPayroll, findDeviations, payrollCsv, payrollImportCsv, agreementDefaultOb, isAgreementDefault, describeObWindow, type ObSettings, type ObRuleKey, type ObWindow } from "@/lib/restaurant-ob";

const fmt = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 2 });

async function loadMonth(projectId: string, month: string) {
  const [y, m] = month.split("-").map(Number);
  const from = `${month}-01`;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const to = `${month}-${String(last).padStart(2, "0")}`;
  const [{ data: shifts, error: se }, { data: emps, error: ee }, { data: proj, error: pe }] = await Promise.all([
    supabase.from("shifts").select("employee_id, shift_date, start_time, end_time").eq("project_id", projectId).gte("shift_date", from).lte("shift_date", to),
    supabase.from("employees").select("id, name, personal_number, companies!inner(project_id)").eq("companies.project_id", projectId),
    supabase.from("projects").select("ob_settings, scheduling_enabled").eq("id", projectId).single(),
  ]);
  if (se || ee || pe) throw se || ee || pe;
  return { from, to, shifts: shifts ?? [], emps: emps ?? [], ob: parseObSettings(proj?.ob_settings), scheduling: proj?.scheduling_enabled !== false };
}

export function RestaurantPayrollPanel({ projectId, standalone = false }: { projectId: string; standalone?: boolean }) {
  const qc = useQueryClient();
  const [month, setMonth] = useState(() => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }).slice(0, 7));
  const { data, isLoading } = useQuery({ queryKey: ["restaurant-payroll", projectId, month], queryFn: () => loadMonth(projectId, month) });
  // Samma granskade pass som Arbetade timmar; hämtas en gång och delas mellan månaderna.
  const { data: attendance, error: attendanceError } = useQuery({ queryKey: ["restaurant-payroll-attendance", projectId], queryFn: () => loadAttendance(supabase, projectId) });
  const [ob, setOb] = useState<ObSettings | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setOb(data.ob); }, [data]);

  const result = useMemo(() => {
    if (!data || !ob || !attendance) return null;
    const people = new Map(data.emps.map((e: any) => [e.id, { name: e.name, personal_number: e.personal_number }]));
    const all = intervalsFromPairs(attendance.safeEvents);
    const pending = attendance.issues.filter((i) => i.blocking && !i.reviewed && i.date >= data.from && i.date <= data.to).length;
    const inMonth = all.filter((i) => { const d = new Date(i.start).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }); return d >= data.from && d <= data.to; });
    return { people, rows: buildPayroll(inMonth, people, ob), deviations: data.scheduling ? findDeviations(data.shifts, inMonth) : [], pending };
  }, [data, ob, attendance]);

  async function saveOb() {
    if (!ob) return;
    setSaving(true);
    const { error } = await supabase.from("projects").update({ ob_settings: ob }).eq("id", projectId);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("OB-reglerna är sparade");
    qc.invalidateQueries({ queryKey: ["restaurant-payroll", projectId] });
  }

  // Appen lämnar filen till telefonens delningsruta; webben laddar ner som förut.
  function download(csv: string, name: string) {
    void deliverFile(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }), name);
  }
  function exportCsv() { if (result) download(payrollCsv(result.rows), `loneunderlag-${month}.csv`); }
  function exportImport() { if (result) download(payrollImportCsv(result.rows, month), `lonefil-${month}.csv`); }

  const RULES: { key: ObRuleKey; label: string; hint: string }[] = [
    { key: "weekday", label: "Vardag (mån–fre)", hint: "Kvällar och nätter" },
    { key: "saturday", label: "Lördag", hint: "Även midsommar-, jul- och nyårsafton" },
    { key: "sunday", label: "Söndag och helgdag", hint: "Samma tid i Från och Till betyder dygnet runt" },
    { key: "night", label: "Nattillägg", hint: "Extra tillägg ovanpå OB, alla dagar" },
  ];
  const setRule = (key: ObRuleKey, patch: Partial<ObWindow>) => setOb((o) => (o ? { ...o, [key]: { ...o[key], ...patch } } : o));

  return (
    <section className={standalone ? "restaurant-payroll-page space-y-4" : "space-y-5"}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {standalone ? <h2 className="text-xl font-semibold">Löneunderlag med OB</h2> : <h3 className="text-base font-semibold">Löneunderlag med OB</h3>}
          {standalone ? <details className="mt-1 text-sm text-muted-foreground"><summary className="cursor-pointer">Om underlaget och lönefilerna</summary><p className="mt-2">Stämplad tid delas upp i ordinarie tid, OB vardag, OB helg och nattillägg.</p><p className="mt-1">Översikt = en rad per person. Lönefil = en rad per person och löneart, för inläsning i lönesystem eller till er redovisningsbyrå.</p></details> : <><p className="text-sm text-muted-foreground">Stämplad tid delas upp i ordinarie tid, OB vardag, OB helg och nattillägg.</p><p className="text-xs text-muted-foreground">Översikt = en rad per person. Lönefil = en rad per person och löneart, för inläsning i lönesystem eller till er redovisningsbyrå.</p></>}
        </div>
        <div className="flex items-end gap-2">
          <div><Label className="text-xs">Månad</Label><Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="h-9" /></div>
          <Button size="sm" onClick={exportCsv} disabled={!result?.rows.length}><Download className="h-4 w-4" /> Översikt</Button>
          <Button size="sm" variant="outline" onClick={exportImport} disabled={!result?.rows.length}><Download className="h-4 w-4" /> Lönefil</Button>
        </div>
      </div>

      <details className="rounded-md border border-border p-3">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium"><Moon className="h-4 w-4" /> OB-regler för verksamheten{ob ? <span className="font-normal text-muted-foreground">· {isAgreementDefault(ob) ? "Gröna riksavtalet" : "Egna tider"}</span> : null}</summary>
        {ob ? (
          <div className="mt-3 space-y-3">
            <p className="text-xs text-muted-foreground">Standard är Gröna riksavtalet (Visita–HRF). Ändra tiderna om ni har ett annat avtal. Varje tid räknas från dagen den börjar; slutar den tidigare än den börjar gäller den till nästa dag.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {RULES.map(({ key, label, hint }) => {
                const w = ob[key];
                return (
                  <div key={key} className="space-y-2 rounded-md border border-border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div><p className="text-sm font-medium">{label}</p><p className="text-xs text-muted-foreground">{hint}</p></div>
                      <Switch checked={w.enabled} onCheckedChange={(v) => setRule(key, { enabled: v })} aria-label={`${label}: räkna OB`} />
                    </div>
                    {w.enabled ? (
                      <div className="grid grid-cols-2 gap-2">
                        <div><Label className="text-xs">Från</Label><Input type="time" value={w.start} onChange={(e) => e.target.value && setRule(key, { start: e.target.value })} className="h-9" /></div>
                        <div><Label className="text-xs">Till</Label><Input type="time" value={w.end} onChange={(e) => e.target.value && setRule(key, { end: e.target.value })} className="h-9" /></div>
                      </div>
                    ) : null}
                    <p className="text-xs text-muted-foreground">{describeObWindow(w)}</p>
                  </div>
                );
              })}
            </div>
            <label className="flex items-center justify-between gap-3 text-sm"><span>Räkna svenska helgdagar som söndag och aftnar som lördag</span><Switch checked={ob.holidays} onCheckedChange={(v) => setOb({ ...ob, holidays: v })} aria-label="Räkna helgdagar och aftnar" /></label>
            <label className="flex items-center justify-between gap-3 text-sm"><span>Påbörjad halvtimme OB räknas som hel halvtimme</span><Switch checked={ob.roundHalfHour} onCheckedChange={(v) => setOb({ ...ob, roundHalfHour: v })} aria-label="Avrunda OB till påbörjad halvtimme" /></label>
            <p className="text-xs text-muted-foreground">Underlaget visar timmar, inte kronor. Storhelgsersättning när jul- eller nyårsafton infaller på en helg hanteras i er lönerutin.</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={saveOb} disabled={saving}>Spara OB-regler</Button>
              <Button size="sm" variant="outline" onClick={() => setOb(agreementDefaultOb())} disabled={isAgreementDefault(ob)}>Återställ till Gröna riksavtalet</Button>
            </div>
          </div>
        ) : null}
      </details>

      {result && result.pending > 0 ? <p role="status" className="flex items-start gap-2 rounded-md border border-border bg-muted px-3 py-2 text-sm"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /><span>{result.pending === 1 ? "1 stämpling väntar" : `${result.pending} stämplingar väntar`} på granskning och räknas inte med ännu. <Link to="/projects/$id/timmar" params={{ id: projectId }} className="font-medium text-primary underline underline-offset-2">Granska under Arbetade timmar</Link></span></p> : null}
      {attendanceError ? <p className="text-sm text-destructive">Stämplingarna kunde inte hämtas. Försök igen.</p> : isLoading || !result ? <p className="text-sm text-muted-foreground">Laddar…</p> : result.rows.length === 0 ? <p className="text-sm text-muted-foreground">Inga avslutade pass den här månaden.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground"><tr>
              <th className="py-1.5 pr-3">Person</th><th className="py-1.5 pr-3 text-right">Ordinarie</th><th className="py-1.5 pr-3 text-right">OB vardag</th><th className="py-1.5 pr-3 text-right">OB helg</th><th className="py-1.5 pr-3 text-right">Natt</th><th className="py-1.5 pr-3 text-right">Totalt</th><th className="py-1.5 text-right">Måltider</th>
            </tr></thead>
            <tbody className="divide-y divide-border">{result.rows.map((r) => (
              <tr key={r.name + r.personal_number}><td className="py-1.5 pr-3">{r.name}</td><td className="py-1.5 pr-3 text-right tabular-nums">{fmt(r.ordinary)} h</td><td className="py-1.5 pr-3 text-right tabular-nums">{fmt(r.weekday)} h</td><td className="py-1.5 pr-3 text-right tabular-nums">{fmt(r.weekend)} h</td><td className="py-1.5 pr-3 text-right tabular-nums">{fmt(r.night)} h</td><td className="py-1.5 pr-3 text-right font-medium tabular-nums">{fmt(r.total)} h</td><td className="py-1.5 text-right tabular-nums">{r.meals}</td></tr>
            ))}</tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">Natt är nattillägget mellan 01 och 06, som läggs ovanpå OB. Underlaget räknar på samma granskade pass som Arbetade timmar. Totalt är den stämplade tiden; OB-timmarna avrundas enligt reglerna ovan. Personalmåltider räknas som ett pass på minst 4 timmar och är ett underlag för kostförmån.</p>
        </div>
      )}

      {result && data?.scheduling && (
        <div>
          <h4 className="flex items-center gap-2 text-sm font-semibold"><AlertTriangle className="h-4 w-4 text-primary" /> Avvikelser mot schemat ({result.deviations.length})</h4>
          {result.deviations.length === 0 ? <p className="mt-1 text-sm text-muted-foreground">Inga avvikelser över 15 minuter.</p> : (
            <ul className="mt-2 divide-y divide-border rounded-md border border-border text-sm">
              {result.deviations.slice(0, 200).map((d, i) => (
                <li key={i} className="flex justify-between gap-3 px-3 py-2"><span>{d.date} · {result.people.get(d.employee_id)?.name ?? "Okänd"}</span><span className="text-muted-foreground">{d.text}</span></li>
              ))}
            </ul>
          )}
          <p className="mt-1 text-xs text-muted-foreground">Stäm av avvikelser med personalen innan timmarna godkänns. Stämplingar ändras aldrig automatiskt.</p>
        </div>
      )}
    </section>
  );
}
