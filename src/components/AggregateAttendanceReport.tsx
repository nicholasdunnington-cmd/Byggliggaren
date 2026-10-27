import { Fragment, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { aggregateByDay, aggregateByHour, toShifts } from "@/lib/aggregate-attendance";
import type { AttendanceRow } from "@/lib/attendance-data";
import { buildAggregatePdf, deliverAggregatePdf } from "@/lib/aggregate-attendance-pdf";

const fmt = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function download(name: string, rows: Record<string, string | number>[]) {
  const keys = Object.keys(rows[0] ?? {});
  const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = "\uFEFF" + [keys.join(";"), ...rows.map(r => keys.map(k => esc(r[k])).join(";"))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
}

export function AggregateAttendanceReport({ events, from, to, blocked, projectName }: { events: AttendanceRow[]; from: string; to: string; blocked: boolean; projectName: string }) {
  const [openDay, setOpenDay] = useState<string | null>(null);
  const shifts = useMemo(() => toShifts(events.map(e => ({ employee_id: e.employee_id, type: e.type, ts: e.ts, company: e.employees?.companies?.name ?? "Okänt företag" }))), [events]);
  const days = useMemo(() => aggregateByDay(shifts, from, to), [shifts, from, to]);
  const companies = useMemo(() => [...new Set(days.flatMap(d => Object.keys(d.byCompany)))].sort(), [days]);
  const total = days.reduce((s, d) => s + d.hours, 0);
  const pdfKey = useMemo(() => JSON.stringify({ days, from, to, blocked, projectName }), [days, from, to, blocked, projectName]);
  const [pdfs, setPdfs] = useState<{ key: string; day: Blob; hour: Blob } | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    setPdfError(null);
    if (!days.length) return;
    const input = { projectName, from, to, blocked, days, hours: days.flatMap(day => aggregateByHour(shifts, day.date)) };
    Promise.all([buildAggregatePdf(input, "day"), buildAggregatePdf(input, "hour")])
      .then(([day, hour]) => { if (!cancelled) setPdfs({ key: pdfKey, day, hour }); })
      .catch(() => { if (!cancelled) setPdfError("Kunde inte skapa PDF. Försök igen genom att välja perioden på nytt."); });
    return () => { cancelled = true; };
  }, [pdfKey, days, shifts, projectName, from, to, blocked]);
  const readyPdfs = pdfs?.key === pdfKey ? pdfs : null;

  function exportDays() {
    download(`samlad_rapport_per_dag_${from}_${to}.csv`, days.map(d => ({
      Datum: d.date, "Antal personer": d.persons, "Max samtidigt": d.peak, Timmar: fmt(d.hours),
      ...Object.fromEntries(companies.map(c => [`Antal – ${c}`, d.byCompany[c] ?? 0])),
    })));
  }
  function exportHours() {
    download(`samlad_rapport_per_timme_${from}_${to}.csv`, days.flatMap(d => aggregateByHour(shifts, d.date).map(h => ({
      Datum: h.date, Timme: `${String(h.hour).padStart(2, "0")}:00–${String(h.hour + 1).padStart(2, "0")}:00`, "Antal på plats": h.present,
    }))));
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Samlad rapport utan namn eller personnummer – visar enbart antal personer på arbetsplatsen. Kan lämnas till Byggnads eller andra parter enligt Byggavtalet. Underlag med namn finns kvar för Skatteverkets kontroll.
      </p>
      {blocked && <p role="alert" className="text-sm text-destructive">Det finns olösta avvikande pass i perioden. De räknas inte med förrän de åtgärdats.</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={exportDays} disabled={!days.length}><Download className="h-4 w-4 mr-1.5" />CSV per dag</Button>
        <Button variant="outline" size="sm" onClick={exportHours} disabled={!days.length}><Download className="h-4 w-4 mr-1.5" />CSV per timme</Button>
        <Button variant="outline" size="sm" disabled={!readyPdfs} onClick={() => { if (readyPdfs) void deliverAggregatePdf(readyPdfs.day, `samlad_rapport_per_dag_${from}_${to}.pdf`); }}><Download className="h-4 w-4 mr-1.5" />PDF per dag</Button>
        <Button variant="outline" size="sm" disabled={!readyPdfs} onClick={() => { if (readyPdfs) void deliverAggregatePdf(readyPdfs.hour, `samlad_rapport_per_timme_${from}_${to}.pdf`); }}><Download className="h-4 w-4 mr-1.5" />PDF per timme</Button>
      </div>
      {pdfError && <p role="alert" className="text-sm text-destructive">{pdfError}</p>}
      {!days.length ? <p className="text-sm text-muted-foreground">Inga avslutade arbetspass under perioden.</p> : <>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-md border p-3"><div className="text-muted-foreground text-xs">Arbetsdagar</div><div className="font-semibold tabular-nums">{days.length}</div></div>
          <div className="rounded-md border p-3"><div className="text-muted-foreground text-xs">Max per dag</div><div className="font-semibold tabular-nums">{Math.max(...days.map(d => d.persons))}</div></div>
          <div className="rounded-md border p-3"><div className="text-muted-foreground text-xs">Totala timmar</div><div className="font-semibold tabular-nums">{fmt(total)}</div></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground"><tr>
              <th className="py-2 pr-3 font-semibold">Datum</th>
              <th className="py-2 pr-3 font-semibold text-right">Personer</th>
              <th className="py-2 pr-3 font-semibold text-right">Max samtidigt</th>
              <th className="py-2 font-semibold text-right">Timmar</th>
            </tr></thead>
            <tbody className="divide-y divide-border">
              {days.map(d => (<Fragment key={d.date}>
                <tr key={d.date} className="cursor-pointer" onClick={() => setOpenDay(openDay === d.date ? null : d.date)}>
                  <td className="py-2 pr-3 font-medium">{d.date}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{d.persons}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{d.peak}</td>
                  <td className="py-2 text-right tabular-nums">{fmt(d.hours)}</td>
                </tr>
                {openDay === d.date && <tr key={d.date + "x"}><td colSpan={4} className="pb-3 text-xs text-muted-foreground">
                  <div className="mb-1">{Object.entries(d.byCompany).map(([c, n]) => `${c}: ${n}`).join(" · ")}</div>
                  <div className="flex flex-wrap gap-1">{aggregateByHour(shifts, d.date).map(h => <span key={h.hour} className="rounded bg-muted px-1.5 py-0.5 tabular-nums">{String(h.hour).padStart(2, "0")}: {h.present}</span>)}</div>
                </td></tr>}
              </Fragment>))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">Tryck på en dag för att se antal per företag och per timme.</p>
      </>}
    </div>
  );
}
