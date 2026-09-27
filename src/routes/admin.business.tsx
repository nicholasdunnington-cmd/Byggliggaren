import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  ReferenceLine,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { adminBusinessAnalytics, type BusinessAnalytics } from "@/lib/business-analytics.functions";

export const Route = createFileRoute("/admin/business")({
  head: () => ({
    meta: [
      { title: "Analytics – Byggliggaren Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BusinessAnalyticsPage,
});

type Preset = "7d" | "30d" | "90d" | "12m" | "custom";

const PRESETS: { key: Preset; label: string }[] = [
  { key: "7d", label: "7 dagar" },
  { key: "30d", label: "30 dagar" },
  { key: "90d", label: "90 dagar" },
  { key: "12m", label: "12 månader" },
  { key: "custom", label: "Anpassat" },
];

function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

function rangeFor(preset: Preset, customFrom: string, customTo: string) {
  const now = new Date();
  const to = new Date(now.getTime() + 86_400_000); // inkludera idag
  if (preset === "custom") {
    return { from: `${customFrom}T00:00:00.000Z`, to: `${customTo}T23:59:59.999Z` };
  }
  const days = preset === "7d" ? 7 : preset === "30d" ? 30 : preset === "90d" ? 90 : 365;
  const from = new Date(to.getTime() - days * 86_400_000);
  return { from: from.toISOString(), to: to.toISOString() };
}

export default function BusinessAnalyticsPage() {
  const [preset, setPreset] = useState<Preset>("30d");
  const [customFrom, setCustomFrom] = useState(isoDay(new Date(Date.now() - 30 * 86_400_000)));
  const [customTo, setCustomTo] = useState(isoDay(new Date()));
  const load = useServerFn(adminBusinessAnalytics);
  const range = useMemo(() => rangeFor(preset, customFrom, customTo), [preset, customFrom, customTo]);

  const { data, isLoading, error } = useQuery<BusinessAnalytics>({
    queryKey: ["admin-business-analytics", range.from, range.to],
    queryFn: () => load({ data: range }) as Promise<BusinessAnalytics>,
    staleTime: 60_000,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Analytics</h1>
          <p className="text-sm text-muted-foreground">Övergripande affärsstatistik – all data är verklig.</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPreset(p.key)}
              className={`rounded-md border px-2.5 py-1.5 text-sm ${
                preset === p.key
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {preset === "custom" && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="rounded-md border border-border bg-background px-2 py-1.5"
          />
          <span className="text-muted-foreground">till</span>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="rounded-md border border-border bg-background px-2 py-1.5"
          />
        </div>
      )}

      {isLoading && <p className="text-sm text-muted-foreground">Laddar statistik…</p>}
      {error && <p className="text-sm text-destructive">Kunde inte ladda statistik: {(error as Error).message}</p>}

      {data && (
        <>
          <KpiGrid data={data} />
          <Insights data={data} />
          <Funnel data={data} />
          <Acquisition data={data} />
          <ProjectsWorkers data={data} />
          <Retention data={data} />
          <Returning data={data} />
          <Referrals data={data} />
          <Trends data={data} />
        </>
      )}
    </div>
  );
}

function Card({ title, children, subtitle }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Delta({ value, prev, suffix }: { value: number | null; prev: number | null; suffix?: string }) {
  if (value === null || prev === null || prev === 0) {
    return <span className="text-xs text-muted-foreground">Ingen jämförelse</span>;
  }
  const diff = suffix === "%" ? value - prev : Math.round(((value - prev) / prev) * 100);
  const up = diff >= 0;
  return (
    <span className={`text-xs ${up ? "text-emerald-600" : "text-destructive"}`}>
      {up ? "+" : ""}
      {diff}
      {suffix === "%" ? " p.e." : "%"} mot föregående period
    </span>
  );
}

function Kpi({
  label,
  value,
  prev,
  suffix,
}: {
  label: string;
  value: number | null;
  prev: number | null;
  suffix?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">
        {value === null ? "–" : value.toLocaleString("sv-SE")}
        {value !== null && suffix === "%" ? "%" : ""}
      </p>
      <Delta value={value} prev={prev} suffix={suffix} />
    </div>
  );
}

function KpiGrid({ data }: { data: BusinessAnalytics }) {
  const k = data.kpi;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Kpi label="Besökare" value={k.visitors.value} prev={k.visitors.prev} />
      <Kpi label="Nya kunder" value={k.newCustomers.value} prev={k.newCustomers.prev} />
      <Kpi label="Nya projekt" value={k.newProjects.value} prev={k.newProjects.prev} />
      <Kpi label="Aktiva kunder" value={k.activeCustomers.value} prev={k.activeCustomers.prev} />
      <Kpi label="Aktiva arbetare" value={k.activeWorkers.value} prev={k.activeWorkers.prev} />
      <Kpi label="M2-retention" value={k.m2Retention.value} prev={k.m2Retention.prev} suffix="%" />
      <Kpi label="Återkommande kunder" value={k.repeatCustomers.value} prev={k.repeatCustomers.prev} suffix="%" />
      <Kpi label="Rekommendationer" value={k.referrals.value} prev={k.referrals.prev} />
    </div>
  );
}

function Insights({ data }: { data: BusinessAnalytics }) {
  if (!data.insights.length && !data.missing.length) return null;
  return (
    <Card title="Viktigaste observationerna">
      <ul className="space-y-1.5 text-sm">
        {data.insights.map((i) => (
          <li key={i} className="flex gap-2">
            <span className="text-primary">•</span>
            <span>{i}</span>
          </li>
        ))}
        {data.missing.map((m) => (
          <li key={m} className="flex gap-2 text-muted-foreground">
            <span>!</span>
            <span>{m}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Funnel({ data }: { data: BusinessAnalytics }) {
  const steps = data.funnel;
  const top = steps[0]?.value || 0;
  return (
    <Card title="Kundfunnel" subtitle="Besökare → registrering → kund → aktiverat projekt → aktiv kund">
      <div className="space-y-2">
        {steps.map((s, i) => {
          const prev = i > 0 ? steps[i - 1].value : null;
          const stepPct = prev ? Math.round((s.value / prev) * 100) : null;
          const totalPct = top ? Math.round((s.value / top) * 1000) / 10 : null;
          return (
            <div key={s.label}>
              {i > 0 && (
                <p className="pb-1 pl-1 text-xs text-muted-foreground">
                  ↓ {stepPct === null ? "–" : `${stepPct}%`}
                </p>
              )}
              <div className="flex items-center gap-3">
                <div className="h-8 flex-1 overflow-hidden rounded bg-surface">
                  <div
                    className="h-full bg-primary/25"
                    style={{ width: `${top ? Math.max((s.value / top) * 100, 1) : 0}%` }}
                  />
                </div>
                <div className="w-56 shrink-0 text-sm">
                  <span className="font-medium tabular-nums">{s.value.toLocaleString("sv-SE")}</span>{" "}
                  <span className="text-muted-foreground">{s.label}</span>
                  {i > 0 && totalPct !== null && (
                    <span className="ml-1 text-xs text-muted-foreground">({totalPct}% totalt)</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Acquisition({ data }: { data: BusinessAnalytics }) {
  return (
    <Card title="Trafikkällor" subtitle="Baserat på befintlig besöksspårning (referrer vid första besök)">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-2">Källa</th>
              <th className="py-2 text-right">Besökare</th>
              <th className="py-2 text-right">Registreringar</th>
              <th className="py-2 text-right">Kunder</th>
              <th className="py-2 text-right">Projekt</th>
            </tr>
          </thead>
          <tbody>
            {data.acquisition.map((a) => (
              <tr key={a.source} className="border-b border-border/60">
                <td className="py-2">{a.source}</td>
                <td className="py-2 text-right tabular-nums">{a.visitors.toLocaleString("sv-SE")}</td>
                <td className="py-2 text-right tabular-nums">{a.signups}</td>
                <td className="py-2 text-right tabular-nums font-medium">{a.customers}</td>
                <td className="py-2 text-right tabular-nums">{a.projects}</td>
              </tr>
            ))}
            {data.acquisition.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3 text-muted-foreground">
                  Ingen besöksdata i perioden.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="rounded-md border border-border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums">{value === null ? "–" : value}</p>
    </div>
  );
}

function ProjectsWorkers({ data }: { data: BusinessAnalytics }) {
  const t = data.totals;
  return (
    <Card title="Projekt & arbetare">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Totalt projekt" value={t.totalProjects} />
        <Stat label="Aktiva projekt" value={t.activeProjects} />
        <Stat label="Nya projekt (period)" value={data.kpi.newProjects.value} />
        <Stat label="Totalt arbetare" value={t.totalWorkers} />
        <Stat label="Aktiva arbetare (period)" value={t.activeWorkers} />
        <Stat label="Snitt arbetare/projekt" value={t.avgWorkersPerProject} />
        <Stat label="Snitt projekt/kund" value={t.avgProjectsPerCustomer} />
        <Stat label="Totalt kunder" value={t.totalCustomers} />
      </div>
      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.trend}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="month" fontSize={11} />
            <YAxis fontSize={11} allowDecimals={false} />
            <Tooltip />
            <Area type="monotone" dataKey="newProjects" name="Nya projekt" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.15} />
            <Area type="monotone" dataKey="activeWorkers" name="Aktiva arbetare" stroke="#f97316" fill="#f97316" fillOpacity={0.12} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function Retention({ data }: { data: BusinessAnalytics }) {
  return (
    <Card
      title="Kundretention"
      subtitle="Andel aktiverade kunder som fortfarande är aktiva (incheckningar eller projektinloggningar) i månad N"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {data.retention.map((r) => (
          <div key={r.label} className="rounded-md border border-border p-3">
            <p className="text-xs text-muted-foreground">{r.label}</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums">{r.rate === null ? "–" : `${r.rate}%`}</p>
            <p className="text-xs text-muted-foreground">
              {r.retained}/{r.eligible} kunder
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Returning({ data }: { data: BusinessAnalytics }) {
  const r = data.repeat;
  return (
    <Card title="Återkommande kunder">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="1 projekt" value={r.one} />
        <Stat label="2 projekt" value={r.two} />
        <Stat label="3+ projekt" value={r.threePlus} />
        <Stat label="Repeat customer rate" value={r.rate === null ? null : `${r.rate}%`} />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {r.projectsFromRepeat} projekt är skapade av kunder som redan hade ett projekt.
      </p>
    </Card>
  );
}

function Referrals({ data }: { data: BusinessAnalytics }) {
  const r = data.referrals;
  return (
    <Card title="Rekommendationer">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Rekommendationer totalt" value={r.total} />
        <Stat label="Registrerade via rekommendation" value={r.signups} />
        <Stat label="Nya kunder via rekommendation" value={r.customers} />
        <Stat label="Konvertering" value={r.conversion === null ? null : `${r.conversion}%`} />
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-2">Avsändare</th>
              <th className="py-2 text-right">Rekommendationer</th>
              <th className="py-2 text-right">Nya kunder</th>
            </tr>
          </thead>
          <tbody>
            {r.top.map((t) => (
              <tr key={t.name} className="border-b border-border/60">
                <td className="py-2">{t.name}</td>
                <td className="py-2 text-right tabular-nums">{t.recommendations}</td>
                <td className="py-2 text-right tabular-nums">{t.customers}</td>
              </tr>
            ))}
            {r.top.length === 0 && (
              <tr>
                <td colSpan={3} className="py-3 text-muted-foreground">
                  Inga rekommendationer ännu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Trends({ data }: { data: BusinessAnalytics }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="Kundtillväxt" subtitle="Nya, tappade och totalt aktiva kunder per vecka sedan juni">
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data.weekly} stackOffset="sign">
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="week" fontSize={10} />
              <YAxis fontSize={10} allowDecimals={false} />
              <Tooltip formatter={(v: number) => Math.abs(v)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine y={0} stroke="var(--border)" />
              <Bar dataKey="newCustomers" name="Nya" stackId="a" fill="var(--primary)" />
              <Bar dataKey="lostCustomers" name="Tappade" stackId="a" fill="var(--destructive)" />
              <Line type="monotone" dataKey="totalCustomers" name="Totalt aktiva" stroke="var(--foreground)" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card title="Projekttillväxt" subtitle="Nya, tappade och totalt aktiva projekt per vecka sedan juni">
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data.weekly} stackOffset="sign">
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="week" fontSize={10} />
              <YAxis fontSize={10} allowDecimals={false} />
              <Tooltip formatter={(v: number) => Math.abs(v)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine y={0} stroke="var(--border)" />
              <Bar dataKey="newProjects" name="Nya" stackId="a" fill="#f97316" />
              <Bar dataKey="lostProjects" name="Tappade" stackId="a" fill="var(--destructive)" />
              <Line type="monotone" dataKey="totalProjects" name="Totalt aktiva" stroke="var(--foreground)" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card title="Prognos projekt" subtitle="Om nettotakten senaste 2 veckorna fortsätter, projekt ligger kvar 6 mån">
        <div className="space-y-3 text-sm">
          <div className="text-muted-foreground">
            Senaste 14 dagarna: {data.projectForecast.new14} nya, {data.projectForecast.lost14} tappade ={" "}
            <span className="font-medium text-foreground">{data.projectForecast.netPerWeek} netto/vecka</span>. Aktiva idag: {data.projectForecast.activeNow}.
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([["3 mån", data.projectForecast.m3], ["6 mån", data.projectForecast.m6], ["9 mån", data.projectForecast.m9]] as const).map(([l, v]) => (
              <div key={l} className="rounded-md border border-border p-3">
                <div className="text-xs text-muted-foreground">Om {l}</div>
                <div className="text-2xl font-semibold tabular-nums">{v}</div>
                <div className="text-xs text-muted-foreground">projekt</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Efter 6 månader avslutas lika många projekt som tillkommer, så antalet planar ut.</p>
        </div>
      </Card>
      <Card title="Aktiva användare" subtitle="Inloggade administratörer och incheckade arbetare per månad">
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.trend}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="month" fontSize={10} />
              <YAxis fontSize={10} allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="activeUsers" name="Aktiva användare" stroke="var(--primary)" dot={false} />
              <Line type="monotone" dataKey="activeWorkers" name="Aktiva arbetare" stroke="#f97316" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
