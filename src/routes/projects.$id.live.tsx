import { PresenceBoard } from "@/components/PresenceBoard";
import { getSiteBrand } from "@/lib/site-brand";
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { Siren } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { fetchCheckIns, fetchProject } from "@/lib/queries";
import { showsCardNumberField } from "@/lib/id-card-number";
import { computeLivePresence, formatTime } from "@/lib/presence";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/projects/$id/live")({
  component: Live,
});

type Row = {
  id: string;
  employee_id: string;
  type: string;
  ts: string;
  employees?: { name: string; role: string | null; companies?: { name: string } | null } | null;
};

function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

type PeriodKey = "today" | "week" | "month" | "prev_month" | "30d" | "all" | "custom";

const PERIOD_LABELS: Record<PeriodKey, string> = {
  today: "Idag",
  week: "Senaste 7 dagarna",
  month: "Denna månad",
  prev_month: "Förra månaden",
  "30d": "Senaste 30 dagarna",
  all: getSiteBrand() === "byggliggaren" ? "Hela projektet" : "Hela perioden",
  custom: "Anpassad period",
};

function periodRange(key: PeriodKey, customFrom: string, customTo: string) {
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  switch (key) {
    case "today":
      return { from: new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), to: endOfToday };
    case "week":
      return { from: endOfToday - 7 * 86400000, to: endOfToday };
    case "30d":
      return { from: endOfToday - 30 * 86400000, to: endOfToday };
    case "prev_month": {
      const from = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      return { from, to: startOfMonth(now).getTime() };
    }
    case "all":
      return { from: 0, to: endOfToday };
    case "custom": {
      const from = customFrom ? new Date(`${customFrom}T00:00:00`).getTime() : 0;
      const to = customTo
        ? new Date(`${customTo}T00:00:00`).getTime() + 86400000
        : endOfToday;
      return { from, to };
    }
    case "month":
    default:
      return { from: startOfMonth(now).getTime(), to: endOfToday };
  }
}

function rangeLabel(key: PeriodKey, from: number, to: number) {
  if (key === "month") return new Date().toLocaleDateString("sv-SE", { month: "long", year: "numeric" });
  if (key === "prev_month")
    return new Date(from).toLocaleDateString("sv-SE", { month: "long", year: "numeric" });
  if (key === "all") return getSiteBrand() === "byggliggaren" ? "Hela projektet" : "Hela perioden";
  if (key === "today") return new Date(from).toLocaleDateString("sv-SE");
  const fmt = (ms: number) => new Date(ms).toLocaleDateString("sv-SE");
  return `${fmt(from)} – ${fmt(Math.min(to, Date.now()) - 1)}`;
}

function formatHours(ms: number) {
  const totalMin = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

/**
 * Pairs in/out check-ins per employee. Any unmatched IN today is paired with now.
 * Returns ms accumulated this calendar month per employee + per company.
 */
function computeMonthlyTotals(rows: Row[], from: number, to: number) {
  const monthStart = from;
  const now = Math.min(to, Date.now());
  // sort ascending by ts
  const sorted = [...rows].sort((a, b) => a.ts.localeCompare(b.ts));
  const openIn: Record<string, number> = {};
  const perEmployee: Record<string, { name: string; company: string; ms: number }> = {};
  const perCompany: Record<string, number> = {};

  function addSpan(eid: string, name: string, company: string, startTs: number, endTs: number) {
    const s = Math.max(startTs, monthStart);
    const e = Math.min(endTs, now);
    if (e <= s) return;
    const ms = e - s;
    if (!perEmployee[eid]) perEmployee[eid] = { name, company, ms: 0 };
    perEmployee[eid].ms += ms;
    perCompany[company || "—"] = (perCompany[company || "—"] || 0) + ms;
  }

  for (const r of sorted) {
    const t = new Date(r.ts).getTime();
    const eid = r.employee_id;
    const name = r.employees?.name ?? "—";
    const company = r.employees?.companies?.name ?? "—";
    if (r.type === "in") {
      openIn[eid] = t;
    } else if (r.type === "out") {
      if (openIn[eid]) {
        addSpan(eid, name, company, openIn[eid], t);
        delete openIn[eid];
      }
    }
  }
  // open ones still on site → count up to now
  for (const eid of Object.keys(openIn)) {
    const lastRow = [...sorted].reverse().find((r) => r.employee_id === eid && r.type === "in");
    const name = lastRow?.employees?.name ?? "—";
    const company = lastRow?.employees?.companies?.name ?? "—";
    addSpan(eid, name, company, openIn[eid], now);
  }

  const employees = Object.entries(perEmployee)
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.ms - a.ms);
  const companies = Object.entries(perCompany)
    .map(([name, ms]) => ({ name, ms }))
    .sort((a, b) => b.ms - a.ms);
  return { employees, companies };
}

function Live() {
  const { id } = useParams({ from: "/projects/$id/live" });
  const { data, refetch } = useQuery({ queryKey: ["checkins", id], queryFn: () => fetchCheckIns(id) });
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });

  useEffect(() => {
    const ch = supabase
      .channel("live-" + id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "check_ins", filter: `project_id=eq.${id}` }, () => refetch())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id, refetch]);

  const [tick, setTick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(i);
  }, []);

  const rows = (data ?? []) as Row[];
  const onSite = computeLivePresence(rows);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const [period, setPeriod] = useState<PeriodKey>("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const { from, to } = periodRange(period, customFrom, customTo);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const totals = useMemo(() => computeMonthlyTotals(rows, from, to), [rows, tick, from, to]);

  const monthLabel = rangeLabel(period, from, to);

  const periodPicker = (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={period} onValueChange={(v) => setPeriod(v as PeriodKey)}>
        <SelectTrigger className="h-9 w-[180px]"><SelectValue /></SelectTrigger>
        <SelectContent>
          {(Object.keys(PERIOD_LABELS) as PeriodKey[]).map((k) => (
            <SelectItem key={k} value={k}>{PERIOD_LABELS[k]}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {period === "custom" && (
        <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:flex sm:w-auto">
          <Input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="h-9 w-full sm:w-40" />
          <span className="text-muted-foreground text-sm">–</span>
          <Input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="h-9 w-full sm:w-40" />
        </div>
      )}
    </div>
  );

  const brand = getSiteBrand();
  // Roll call and BAS roles belong to construction sites only, never workshops or other brands.
  const isConstructionSite = showsCardNumberField(brand, (project as { industry?: string | null } | undefined)?.industry);
  return (
    <div className="space-y-6">
    {brand !== "pizza" && brand !== "personalloggen" && (
      <div className="border-b border-border pb-6">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">{brand === "byggliggaren" ? "Status på arbetsplatsen" : "Status i verksamheten"} <span className="normal-case font-normal">(svensk tid)</span></h2>
        {isConstructionSite && (
          <Link to="/projects/$id/atersamling" params={{ id }} className="mb-4 flex items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium hover:bg-destructive/10">
            <span className="inline-flex items-center gap-2"><Siren className="h-4 w-4 text-destructive" />Återsamlingslista vid larm eller övning</span>
            <span className="text-xs text-destructive">Öppna →</span>
          </Link>
        )}
        <PresenceBoard projectId={id} />
      </div>
    )}
    <div className="grid lg:grid-cols-2 gap-6">
      {/* På plats */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">På plats <span className="text-xs font-normal text-muted-foreground">(svensk tid)</span></h2>
          <span className="text-sm text-muted-foreground">{onSite.length} person{onSite.length === 1 ? "" : "er"}</span>
        </div>
        {onSite.length === 0 ? (
          <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-8 text-center">Ingen incheckad just nu.</p>
        ) : (
          <ul className="border border-border rounded-md bg-card divide-y divide-border">
            {onSite.map((p) => (
              <li key={p.id} className="px-4 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-medium truncate">{p.name}</div>
                  <div className="text-sm text-muted-foreground truncate">{p.company} · {p.role || "—"}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">IN</div>
                  <div className="text-sm font-mono">{formatTime(p.inTime)}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Ackumulerad tid */}
      <div className="space-y-6">
        {periodPicker}
        <div>
          <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
            <h2 className="text-lg font-semibold">Tid per anställd</h2>
            <span className="text-xs text-muted-foreground capitalize">{monthLabel}</span>
          </div>
          {totals.employees.length === 0 ? (
            <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-6 text-center">Ingen registrerad tid för den valda perioden.</p>
          ) : (
            <div className="border border-border rounded-md bg-card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Namn</th>
                    <th className="px-3 py-2">Företag</th>
                    <th className="px-3 py-2 text-right">Tid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {totals.employees.map((e) => (
                    <tr key={e.id}>
                      <td className="px-3 py-2 font-medium">{e.name}</td>
                      <td className="px-3 py-2 text-muted-foreground">{e.company}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatHours(e.ms)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Tid per företag</h2>
            <span className="text-xs text-muted-foreground capitalize">{monthLabel}</span>
          </div>
          {totals.companies.length === 0 ? (
            <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-6 text-center">—</p>
          ) : (
            <div className="border border-border rounded-md bg-card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Företag</th>
                    <th className="px-3 py-2 text-right">Tid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {totals.companies.map((c) => (
                    <tr key={c.name}>
                      <td className="px-3 py-2 font-medium">{c.name}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatHours(c.ms)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
