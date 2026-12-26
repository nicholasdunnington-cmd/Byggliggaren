import { deliverFile } from "@/lib/app-share";
import { createFileRoute, useParams } from "@tanstack/react-router";
import { csvCell } from "@/lib/csv-safe";
import { getSiteBrand } from "@/lib/site-brand";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Download, FileText } from "lucide-react";
import { summarizeForClient } from "@/lib/client-report";
import { toast } from "sonner";
import { computeHours, groupByCompany, type CheckInEvent, type EmployeeInfo } from "@/lib/hours";
import { useServerFn } from "@tanstack/react-start";
import { getAttendanceReport } from "@/lib/attendance.functions";
import { AttendanceReport } from "@/components/AttendanceReport";
import { AggregateAttendanceReport } from "@/components/AggregateAttendanceReport";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAppMode } from "@/lib/app-mode";

export const Route = createFileRoute("/projects/$id/timmar")({
  head: () => {
    const brand = getSiteBrand() === "personalloggen" ? "Restaurangboken" : getSiteBrand() === "pizza" ? "Pizzaregistret" : "Byggliggaren";
    const title = `Arbetade timmar och avvikelser – ${brand}`;
    const description = "Projektets arbetade timmar, avvikande pass och spårbara rättelser.";
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] };
  },
  component: HoursPage,
});

const ymd = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });

async function fetchPeriod(projectId: string, from: string, to: string) {
  // Hämta en dag före/efter för att kunna para ihop pass som korsar gränsen.
  const start = new Date(`${from}T00:00:00`);
  start.setDate(start.getDate() - 1);
  const end = new Date(`${to}T23:59:59`);
  end.setDate(end.getDate() + 1);
  const all: any[] = [];
  for (let page = 0; page < 50; page++) {
    const { data, error } = await supabase
      .from("check_ins")
      .select("employee_id, type, ts, employees(id, name, personal_number, companies(name, org_nr))")
      .eq("project_id", projectId)
      .gte("ts", start.toISOString())
      .lte("ts", end.toISOString())
      .order("ts", { ascending: true })
      .range(page * 1000, page * 1000 + 999);
    if (error) throw error;
    all.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return all;
}

function HoursPage() {
  const nativeApp = useAppMode().native;
  const [tab, setTab] = useState("hours");
  const { id } = useParams({ from: "/projects/$id/timmar" });
  const today = new Date();
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const [from, setFrom] = useState(ymd(first));
  const [to, setTo] = useState(ymd(today));
  const getReport = useServerFn(getAttendanceReport);

  const { data: report, isLoading, error } = useQuery({
    queryKey: ["attendance-report", id],
    queryFn: () => getReport({ data: { projectId: id } }),
    enabled: !!from && !!to && from <= to,
    refetchInterval: 60000,
  });
  const data = report?.safeEvents;
  const blocked = (report?.issues ?? []).some(i => i.blocking && !i.reviewed && i.date >= from && i.date <= to);

  const groups = useMemo(() => {
    const rows = data ?? [];
    const events: CheckInEvent[] = rows.map((r) => ({ employee_id: r.employee_id, type: r.type as "in" | "out", ts: r.ts }));
    const emps = new Map<string, EmployeeInfo>();
    for (const r of rows) {
      if (!r.employees || emps.has(r.employee_id)) continue;
      emps.set(r.employee_id, {
        id: r.employee_id,
        name: r.employees.name,
        personal_number: r.employees.personal_number,
        company_name: r.employees.companies?.name ?? "—",
        company_org_nr: r.employees.companies?.org_nr ?? null,
      });
    }
    const hours = computeHours(events, [...emps.values()])
      .map((e) => {
        const days = e.days.filter((d) => d.date >= from && d.date <= to);
        return { ...e, days, total: Math.round(days.reduce((s, d) => s + d.hours, 0) * 100) / 100 };
      })
      .filter((e) => e.days.length > 0);
    return groupByCompany(hours);
  }, [data, from, to]);

  const grand = groups.reduce((s, g) => s + g.total, 0);
  const fmt = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function onExport() {
    if (blocked || !report || error) return;
    const rows = groups.flatMap((g) =>
      g.employees.map((e) => ({
        Företag: g.company_name,
        "Org.nr": g.company_org_nr ?? "",
        Namn: e.name,
        Personnummer: e.personal_number ?? "",
        Dagar: e.days.length,
        Timmar: fmt(e.total),
      })),
    );
    const keys = Object.keys(rows[0] ?? {});
    const esc = csvCell;
    const csv = "\uFEFF" + [keys.join(";"), ...rows.map((r: any) => keys.map((k) => esc(r[k])).join(";"))].join("\n");
    void deliverFile(new Blob([csv], { type: "text/csv;charset=utf-8" }), `timmar_${from}_${to}.csv`);
  }

  const isConstruction = !["personalloggen", "pizza"].includes(getSiteBrand());
  const [pdfBusy, setPdfBusy] = useState(false);
  async function onClientReport() {
    if (!groups.length) return;
    setPdfBusy(true);
    try {
      const { data: p } = await supabase.from("projects").select("name,address,city,byggherre,huvudentreprenor").eq("id", id).single();
      const { buildClientReportPdf } = await import("@/lib/client-report-pdf");
      const blob = await buildClientReportPdf(summarizeForClient(groups), {
        projectName: p?.name ?? report?.projectName ?? "", address: [p?.address, p?.city].filter(Boolean).join(", "),
        byggherre: p?.byggherre ?? "", huvudentreprenor: p?.huvudentreprenor ?? "", from, to, preliminary: blocked,
      });
      await deliverFile(blob, `narvarosammanstallning_${from}_${to}.pdf`);
    } catch { toast.error("Kunde inte skapa rapporten"); } finally { setPdfBusy(false); }
  }

  return (
    <div className="space-y-6">
      <div className="restaurant-page-heading">
        <h2 className="text-xl font-semibold">Arbetade timmar</h2>
        {nativeApp && getSiteBrand() === "personalloggen" ? <details className="text-sm text-muted-foreground"><summary className="cursor-pointer">Så beräknas timmarna</summary><p className="mt-2">Välj period för att se arbetade timmar per person. Beräknas från in- och utstämplingar; pass utan utstämpling räknas inte.</p></details> : <p className="text-sm text-muted-foreground">
          Välj period för att se arbetade timmar per person. Beräknas från in- och utstämplingar; pass utan utstämpling räknas inte.
        </p>}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
          <div className="min-w-0 space-y-1">
            <Label htmlFor="from">Från</Label>
            <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-full sm:w-44" />
          </div>
          <div className="min-w-0 space-y-1">
            <Label htmlFor="to">Till</Label>
            <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-full sm:w-44" />
          </div>
        </div>
        <Button variant="outline" onClick={onExport} disabled={groups.length === 0 || blocked || !!error || isLoading}>
          <Download className="h-4 w-4 mr-1.5" /> Exportera CSV
        </Button>
        {isConstruction && (
          <Button variant="outline" onClick={onClientReport} disabled={groups.length === 0 || !!error || isLoading || pdfBusy}>
            <FileText className="h-4 w-4 mr-1.5" /> {pdfBusy ? "Skapar…" : "Rapport till beställare (PDF)"}
          </Button>
        )}
      </div>
      {isConstruction && groups.length > 0 && <p className="text-xs text-muted-foreground -mt-3">Rapporten visar företag, antal personer, dagar och timmar för vald period – utan personnummer – och kan bifogas till beställaren.</p>}

      {from > to && <p className="text-sm text-destructive">Från-datum måste vara före till-datum.</p>}
      {blocked && (nativeApp ? <section role="alert" className="flex items-start gap-3 border-l-4 border-warning bg-warning/10 p-4"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" /><div className="min-w-0"><p className="text-sm font-semibold">{(report?.issues ?? []).filter(i => i.blocking && !i.reviewed && i.date >= from && i.date <= to).length} avvikande pass behöver granskas före export</p><p className="mt-1 text-sm text-muted-foreground">Summeringen är preliminär. Löneexporten är spärrad tills passen har granskats.</p><Button variant="outline" size="sm" className="mt-3" onClick={() => setTab("issues")}>Granska passen</Button></div></section> : <p role="alert" className="text-sm text-destructive">Olösta avvikande pass finns. Summeringen är preliminär och CSV för löneunderlag är spärrad.</p>)}
      <Tabs value={tab} onValueChange={setTab}><TabsList className="flex-wrap h-auto"><TabsTrigger value="hours">Arbetade timmar</TabsTrigger><TabsTrigger value="issues">Avvikande pass</TabsTrigger>{isConstruction && <TabsTrigger value="aggregate">Samlad rapport</TabsTrigger>}</TabsList><TabsContent value="issues"><AttendanceReport projectId={id} from={from} to={to}/></TabsContent>{isConstruction && <TabsContent value="aggregate"><AggregateAttendanceReport events={(data ?? []) as any} from={from} to={to} blocked={blocked} projectName={report?.projectName ?? ""}/></TabsContent>}<TabsContent value="hours">
      {error && <p className="text-sm text-destructive">Kunde inte hämta stämplingar.</p>}
      {isLoading && <p className="text-sm text-muted-foreground">Laddar…</p>}
      {!isLoading && groups.length === 0 && from <= to && (
        <p className="text-sm text-muted-foreground">Inga avslutade arbetspass under perioden.</p>
      )}

      {groups.length > 0 && (
        <p className="text-sm">
          Totalt: <span className="font-semibold tabular-nums">{fmt(grand)} h</span>
        </p>
      )}

      {groups.map((g) => (
        <div key={g.company_name + (g.company_org_nr ?? "")}>
          <div className="flex justify-between items-baseline mb-2">
            <h3 className="text-sm font-medium">
              {g.company_name} {g.company_org_nr && <span className="text-muted-foreground">({g.company_org_nr})</span>}
            </h3>
            <span className="text-sm tabular-nums text-muted-foreground">{fmt(g.total)} h</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[480px]">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Namn</th>
                  <th className="py-2 pr-3 font-semibold">Personnummer</th>
                  <th className="py-2 pr-3 font-semibold text-right">Dagar</th>
                  <th className="py-2 font-semibold text-right">Timmar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {g.employees.map((e) => (
                  <tr key={e.employee_id}>
                    <td className="py-2 pr-3 font-medium">{e.name}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{e.personal_number || "—"}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{e.days.length}</td>
                    <td className="py-2 text-right tabular-nums font-medium">{fmt(e.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      </TabsContent></Tabs>
    </div>
  );
}
