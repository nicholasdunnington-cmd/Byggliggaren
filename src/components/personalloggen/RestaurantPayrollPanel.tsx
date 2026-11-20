import { useMemo, useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Download, Moon, AlertTriangle } from "lucide-react";
import { parseObSettings, pairCheckIns, buildPayroll, findDeviations, payrollCsv, payrollImportCsv, type ObSettings } from "@/lib/restaurant-ob";

const fmt = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 2 });

async function loadMonth(projectId: string, month: string) {
  const [y, m] = month.split("-").map(Number);
  const from = `${month}-01`;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const to = `${month}-${String(last).padStart(2, "0")}`;
  const start = new Date(Date.UTC(y, m - 1, 1) - 86400_000).toISOString();
  const end = new Date(Date.UTC(y, m, 1) + 86400_000).toISOString();
  const checks: any[] = [];
  for (let page = 0; page < 50; page++) {
    const { data, error } = await supabase.from("check_ins").select("employee_id, type, ts").eq("project_id", projectId).gte("ts", start).lte("ts", end).order("ts").range(page * 1000, page * 1000 + 999);
    if (error) throw error;
    checks.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  const [{ data: shifts, error: se }, { data: emps, error: ee }, { data: proj, error: pe }] = await Promise.all([
    supabase.from("shifts").select("employee_id, shift_date, start_time, end_time").eq("project_id", projectId).gte("shift_date", from).lte("shift_date", to),
    supabase.from("employees").select("id, name, personal_number, companies!inner(project_id)").eq("companies.project_id", projectId),
    supabase.from("projects").select("ob_settings, scheduling_enabled").eq("id", projectId).single(),
  ]);
  if (se || ee || pe) throw se || ee || pe;
  return { from, to, checks, shifts: shifts ?? [], emps: emps ?? [], ob: parseObSettings(proj?.ob_settings), scheduling: proj?.scheduling_enabled !== false };
}

export function RestaurantPayrollPanel({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const [month, setMonth] = useState(() => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }).slice(0, 7));
  const { data, isLoading } = useQuery({ queryKey: ["restaurant-payroll", projectId, month], queryFn: () => loadMonth(projectId, month) });
  const [ob, setOb] = useState<ObSettings | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setOb(data.ob); }, [data]);

  const result = useMemo(() => {
    if (!data || !ob) return null;
    const people = new Map(data.emps.map((e: any) => [e.id, { name: e.name, personal_number: e.personal_number }]));
    const all = pairCheckIns(data.checks as any);
    const inMonth = all.filter((i) => { const d = new Date(i.start).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }); return d >= data.from && d <= data.to; });
    return { people, rows: buildPayroll(inMonth, people, ob), deviations: data.scheduling ? findDeviations(data.shifts, inMonth) : [] };
  }, [data, ob]);

  async function saveOb() {
    if (!ob) return;
    setSaving(true);
    const { error } = await supabase.from("projects").update({ ob_settings: ob }).eq("id", projectId);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("OB-tiderna är sparade");
    qc.invalidateQueries({ queryKey: ["restaurant-payroll", projectId] });
  }

  function download(csv: string, name: string) {
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function exportCsv() { if (result) download(payrollCsv(result.rows), `loneunderlag-${month}.csv`); }
  function exportImport() { if (result) download(payrollImportCsv(result.rows, month), `lonefil-${month}.csv`); }

  const field = (key: keyof ObSettings, label: string) => (
    <div><Label className="text-xs">{label}</Label><Input type="time" value={ob?.[key] ?? ""} onChange={(e) => setOb((o) => (o ? { ...o, [key]: e.target.value } : o))} className="h-9" /></div>
  );

  return (
    <section className="space-y-5 border-t border-border py-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Löneunderlag med OB</h3>
          <p className="text-sm text-muted-foreground">Stämplad tid delas upp i ordinarie tid, OB vardag och OB helg.</p>
          <p className="text-xs text-muted-foreground">Översikt = en rad per person. Lönefil = en rad per person och löneart, för inläsning i lönesystem eller till er redovisningsbyrå.</p>
        </div>
        <div className="flex items-end gap-2">
          <div><Label className="text-xs">Månad</Label><Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="h-9" /></div>
          <Button size="sm" onClick={exportCsv} disabled={!result?.rows.length}><Download className="h-4 w-4" /> Översikt</Button>
          <Button size="sm" variant="outline" onClick={exportImport} disabled={!result?.rows.length}><Download className="h-4 w-4" /> Lönefil</Button>
        </div>
      </div>

      <details className="rounded-md border border-border p-3">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium"><Moon className="h-4 w-4" /> OB-tider för verksamheten</summary>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {field("weekdayStart", "Vardag OB från")}{field("weekdayEnd", "Vardag OB till")}
          {field("weekendStart", "Helg-OB från fredag")}{field("weekendEnd", "Helg-OB till måndag")}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Anpassa tiderna efter ert avtal. Underlaget visar timmar; ersättningsnivåer hanteras i er lönerutin.</p>
        <Button size="sm" className="mt-3" onClick={saveOb} disabled={saving}>Spara OB-tider</Button>
      </details>

      {isLoading || !result ? <p className="text-sm text-muted-foreground">Laddar…</p> : result.rows.length === 0 ? <p className="text-sm text-muted-foreground">Inga avslutade pass den här månaden.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground"><tr>
              <th className="py-1.5 pr-3">Person</th><th className="py-1.5 pr-3 text-right">Ordinarie</th><th className="py-1.5 pr-3 text-right">OB vardag</th><th className="py-1.5 pr-3 text-right">OB helg</th><th className="py-1.5 pr-3 text-right">Totalt</th><th className="py-1.5 text-right">Måltider</th>
            </tr></thead>
            <tbody className="divide-y divide-border">{result.rows.map((r) => (
              <tr key={r.name + r.personal_number}><td className="py-1.5 pr-3">{r.name}</td><td className="py-1.5 pr-3 text-right tabular-nums">{fmt(r.ordinary)} h</td><td className="py-1.5 pr-3 text-right tabular-nums">{fmt(r.weekday)} h</td><td className="py-1.5 pr-3 text-right tabular-nums">{fmt(r.weekend)} h</td><td className="py-1.5 pr-3 text-right font-medium tabular-nums">{fmt(r.total)} h</td><td className="py-1.5 text-right tabular-nums">{r.meals}</td></tr>
            ))}</tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">Personalmåltider räknas som ett pass på minst 4 timmar och är ett underlag för kostförmån.</p>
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
