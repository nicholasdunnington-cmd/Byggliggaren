import { createFileRoute, useParams } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { computeHours, groupByCompany, type CheckInEvent, type EmployeeInfo } from "@/lib/hours";

export const Route = createFileRoute("/projects/$id/timmar")({
  head: () => ({ meta: [{ title: getSiteBrand() === "personalloggen" ? "Arbetade timmar – restaurangboken.se" : getSiteBrand() === "pizza" ? "Arbetade timmar – Pizzaregistret" : "Arbetade timmar – Byggliggaren" }, { name: "robots", content: "noindex" }] }),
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
  const { id } = useParams({ from: "/projects/$id/timmar" });
  const today = new Date();
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const [from, setFrom] = useState(ymd(first));
  const [to, setTo] = useState(ymd(today));

  const { data, isLoading, error } = useQuery({
    queryKey: ["hours", id, from, to],
    queryFn: () => fetchPeriod(id, from, to),
    enabled: !!from && !!to && from <= to,
  });

  const groups = useMemo(() => {
    const rows = data ?? [];
    const events: CheckInEvent[] = rows.map((r) => ({ employee_id: r.employee_id, type: r.type, ts: r.ts }));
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
    const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = "\uFEFF" + [keys.join(";"), ...rows.map((r: any) => keys.map((k) => esc(r[k])).join(";"))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `timmar_${from}_${to}.csv`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Arbetade timmar</h2>
        <p className="text-sm text-muted-foreground">
          Välj period för att se arbetade timmar per person. Beräknas från in- och utstämplingar; pass utan utstämpling räknas inte.
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="from">Från</Label>
          <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">Till</Label>
          <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <Button variant="outline" onClick={onExport} disabled={groups.length === 0}>
          <Download className="h-4 w-4 mr-1.5" /> Exportera CSV
        </Button>
      </div>

      {from > to && <p className="text-sm text-destructive">Från-datum måste vara före till-datum.</p>}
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
    </div>
  );
}
