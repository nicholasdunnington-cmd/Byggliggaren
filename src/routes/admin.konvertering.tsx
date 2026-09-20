import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminConversionFunnel, type ConversionFunnel } from "@/lib/conversion-funnel.functions";

export const Route = createFileRoute("/admin/konvertering")({
  head: () => ({
    meta: [{ title: "Konvertering – Byggliggaren Admin" }, { name: "robots", content: "noindex" }],
  }),
  component: ConversionPage,
});

type Preset = "30d" | "90d" | "12m";
const PRESETS: { key: Preset; label: string; days: number }[] = [
  { key: "30d", label: "30 dagar", days: 30 },
  { key: "90d", label: "90 dagar", days: 90 },
  { key: "12m", label: "12 månader", days: 365 },
];

function fmtHours(h: number | null) {
  if (h === null) return "–";
  if (h < 48) return `${Math.round(h)} h`;
  return `${Math.round(h / 24)} dygn`;
}

function Card({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{title}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function ConversionPage() {
  const [preset, setPreset] = useState<Preset>("90d");
  const load = useServerFn(adminConversionFunnel);
  const range = useMemo(() => {
    const days = PRESETS.find((p) => p.key === preset)!.days;
    const to = new Date(Date.now() + 86_400_000);
    return { from: new Date(to.getTime() - days * 86_400_000).toISOString(), to: to.toISOString() };
  }, [preset]);

  const { data, isLoading, error } = useQuery<ConversionFunnel>({
    queryKey: ["admin-conversion-funnel", range.from, range.to],
    queryFn: () => load({ data: range }) as Promise<ConversionFunnel>,
    staleTime: 60_000,
  });

  const maxStep = data?.steps[0]?.value || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Konvertering – besök till första incheckning</h1>
          <p className="text-sm text-muted-foreground">
            Verklig data. Registreringar i perioden följs hela vägen fram till första incheckningen.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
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

      {isLoading && <p className="text-sm text-muted-foreground">Hämtar data…</p>}
      {error && <p className="text-sm text-destructive">Kunde inte hämta data.</p>}

      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card
              title="Besök → incheckning"
              value={
                data.steps[0].value
                  ? `${((data.steps[4].value / data.steps[0].value) * 100).toFixed(2)} %`
                  : "–"
              }
              sub={`${data.steps[4].value} av ${data.steps[0].value} besökare`}
            />
            <Card
              title="Registrering → incheckning"
              value={data.steps[1].value ? `${Math.round((data.steps[4].value / data.steps[1].value) * 100)} %` : "–"}
              sub={`${data.steps[4].value} av ${data.steps[1].value} registrerade`}
            />
            <Card title="Betalning → incheckning" value={fmtHours(data.timing.activationToCheckin)} sub="median" />
            <Card title="Registrering → incheckning" value={fmtHours(data.timing.signupToCheckin)} sub="median total tid" />
          </div>

          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="text-sm font-semibold">Tratt</h2>
            <div className="mt-3 space-y-2">
              {data.steps.map((s) => (
                <div key={s.label}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span>{s.label}</span>
                    <span className="text-muted-foreground">
                      {s.value}
                      {s.stepRate !== null && <span className="ml-2">({s.stepRate} % vidare)</span>}
                      {s.lost ? <span className="ml-2 text-destructive">−{s.lost}</span> : null}
                    </span>
                  </div>
                  <div className="mt-1 h-3 w-full rounded bg-surface">
                    <div
                      className="h-3 rounded bg-primary"
                      style={{ width: `${Math.max((s.value / maxStep) * 100, s.value ? 1 : 0)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
              <div className="text-muted-foreground">
                Registrering → projekt: <span className="text-foreground">{fmtHours(data.timing.signupToProject)}</span>
              </div>
              <div className="text-muted-foreground">
                Projekt → betalning: <span className="text-foreground">{fmtHours(data.timing.projectToActivation)}</span>
              </div>
              <div className="text-muted-foreground">
                Betalning → incheckning:{" "}
                <span className="text-foreground">{fmtHours(data.timing.activationToCheckin)}</span>
              </div>
            </div>
          </section>

          {data.insights.length > 0 && (
            <section className="rounded-lg border border-border bg-card p-4">
              <h2 className="text-sm font-semibold">Insikter</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {data.insights.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-lg border border-border bg-card p-4 overflow-x-auto">
            <h2 className="text-sm font-semibold">Per trafikkälla</h2>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-1.5">Källa</th>
                  <th className="py-1.5">Besök</th>
                  <th className="py-1.5">Registrering</th>
                  <th className="py-1.5">Projekt</th>
                  <th className="py-1.5">Betalt</th>
                  <th className="py-1.5">Incheckning</th>
                  <th className="py-1.5">Reg → incheckning</th>
                </tr>
              </thead>
              <tbody>
                {data.bySource.map((r) => (
                  <tr key={r.source} className="border-t border-border">
                    <td className="py-1.5">{r.source}</td>
                    <td className="py-1.5">{r.visitors}</td>
                    <td className="py-1.5">{r.signups}</td>
                    <td className="py-1.5">{r.projects}</td>
                    <td className="py-1.5">{r.activated}</td>
                    <td className="py-1.5">{r.checkins}</td>
                    <td className="py-1.5">{r.rate === null ? "–" : `${r.rate} %`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="rounded-lg border border-border bg-card p-4 overflow-x-auto">
            <h2 className="text-sm font-semibold">Kohorter per månad (alla registrerade)</h2>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-1.5">Månad</th>
                  <th className="py-1.5">Registrering</th>
                  <th className="py-1.5">Projekt</th>
                  <th className="py-1.5">Betalt</th>
                  <th className="py-1.5">Incheckning</th>
                  <th className="py-1.5">Andel</th>
                </tr>
              </thead>
              <tbody>
                {data.byMonth.map((m) => (
                  <tr key={m.month} className="border-t border-border">
                    <td className="py-1.5">{m.month}</td>
                    <td className="py-1.5">{m.signups}</td>
                    <td className="py-1.5">{m.projects}</td>
                    <td className="py-1.5">{m.activated}</td>
                    <td className="py-1.5">{m.checkins}</td>
                    <td className="py-1.5">{m.rate === null ? "–" : `${m.rate} %`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="rounded-lg border border-border bg-card p-4 overflow-x-auto">
            <h2 className="text-sm font-semibold">Betalt men aldrig incheckat</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Kunder som har betalat men vars personalliggare aldrig använts – högst risk att tappas.
            </p>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-1.5">Kund</th>
                  <th className="py-1.5">Projekt</th>
                  <th className="py-1.5">Betalade</th>
                  <th className="py-1.5">Dagar sedan</th>
                  <th className="py-1.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.stuck.length === 0 && (
                  <tr>
                    <td className="py-2 text-muted-foreground" colSpan={5}>
                      Alla betalande projekt har minst en incheckning.
                    </td>
                  </tr>
                )}
                {data.stuck.map((s) => (
                  <tr key={`${s.projectId}-${s.activatedAt}`} className="border-t border-border">
                    <td className="py-1.5">{s.name || s.email || "–"}</td>
                    <td className="py-1.5">{s.projectName ?? "–"}</td>
                    <td className="py-1.5">{s.activatedAt.slice(0, 10)}</td>
                    <td className="py-1.5">{s.daysSince}</td>
                    <td className="py-1.5">{s.active ? "Aktivt" : "Inaktivt"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="rounded-lg border border-border bg-card p-4 overflow-x-auto">
            <h2 className="text-sm font-semibold">Registrerade utan projekt</h2>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-1.5">Kund</th>
                  <th className="py-1.5">Källa</th>
                  <th className="py-1.5">Registrerade</th>
                  <th className="py-1.5">Dagar sedan</th>
                </tr>
              </thead>
              <tbody>
                {data.noProject.map((n) => (
                  <tr key={`${n.email}-${n.signupAt}`} className="border-t border-border">
                    <td className="py-1.5">{n.name || n.email || "–"}</td>
                    <td className="py-1.5">{n.source}</td>
                    <td className="py-1.5">{n.signupAt.slice(0, 10)}</td>
                    <td className="py-1.5">{n.daysSince}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
