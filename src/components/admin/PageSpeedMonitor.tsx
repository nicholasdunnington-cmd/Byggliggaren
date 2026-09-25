import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Gauge } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { adminListSpeedChecks, adminRunSpeedCheck, type SpeedRow } from "@/lib/page-speed.functions";

const PAGES = ["Startsida", "Inloggning"];

function rating(ms: number | null) {
  if (ms == null) return "text-destructive";
  if (ms < 800) return "text-emerald-600";
  if (ms < 1800) return "text-brand-accent";
  return "text-destructive";
}

function avg(rows: SpeedRow[]) {
  const v = rows.map((r) => r.total_ms).filter((x): x is number => x != null);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}

function Sparkline({ rows }: { rows: SpeedRow[] }) {
  const pts = [...rows].reverse().slice(-60);
  if (pts.length < 2) return null;
  const max = Math.max(...pts.map((r) => r.total_ms ?? 0), 1);
  const w = 300, h = 50;
  const d = pts.map((r, i) => `${(i / (pts.length - 1)) * w},${h - ((r.total_ms ?? 0) / max) * h}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-12 text-primary" preserveAspectRatio="none">
      <polyline points={d} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function PageSpeedMonitor() {
  const listFn = useServerFn(adminListSpeedChecks);
  const runFn = useServerFn(adminRunSpeedCheck);
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ["admin", "speed-checks"], queryFn: () => listFn() });
  const run = useMutation({
    mutationFn: () => runFn(),
    onSuccess: (rows) => {
      toast.success(rows.map((r) => `${r.page}: ${r.total_ms} ms`).join(" · "));
      qc.invalidateQueries({ queryKey: ["admin", "speed-checks"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const now = Date.now();
  const day = 86400000;

  return (
    <section className="rounded-lg border border-border bg-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Gauge className="h-5 w-5" /> Sidhastighet</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Mäter hur snabbt byggliggaren.com svarar (median av tre mätningar). Körs automatiskt varje dag och sparas över tid.
          </p>
        </div>
        <Button size="sm" onClick={() => run.mutate()} disabled={run.isPending}>
          {run.isPending ? "Mäter…" : "Testa hastighet nu"}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {PAGES.map((p) => {
          const rows = data.filter((r) => r.page === p);
          const last = rows[0];
          const week = avg(rows.filter((r) => now - +new Date(r.created_at) < 7 * day));
          const prev = avg(rows.filter((r) => { const a = now - +new Date(r.created_at); return a >= 7 * day && a < 37 * day; }));
          return (
            <div key={p} className="rounded-md border border-border p-4">
              <div className="flex items-baseline justify-between">
                <span className="font-medium">{p}</span>
                <span className={`text-2xl font-semibold ${rating(last?.total_ms ?? null)}`}>
                  {last ? `${last.total_ms} ms` : "–"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Första svar {last?.ttfb_ms ?? "–"} ms · Snitt 7 dagar {week ?? "–"} ms · Snitt föregående 30 dagar {prev ?? "–"} ms
              </p>
              {week != null && prev != null && (
                <p className={`text-xs mt-1 ${week > prev * 1.2 ? "text-destructive" : "text-muted-foreground"}`}>
                  {week > prev * 1.2 ? "Långsammare än tidigare" : "Stabil eller snabbare"} ({Math.round(((week - prev) / prev) * 100)} %)
                </p>
              )}
              <Sparkline rows={rows} />
            </div>
          );
        })}
      </div>

      <div className="max-h-72 overflow-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground">
            <tr><th className="py-1">Tid</th><th>Sida</th><th>Total</th><th>Första svar</th><th>Storlek</th><th>Status</th><th>Typ</th></tr>
          </thead>
          <tbody>
            {data.slice(0, 100).map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="py-1">{new Date(r.created_at).toLocaleString("sv-SE")}</td>
                <td>{r.page}</td>
                <td className={rating(r.total_ms)}>{r.total_ms} ms</td>
                <td>{r.ttfb_ms ?? "–"} ms</td>
                <td>{r.bytes ? `${Math.round(r.bytes / 1024)} kB` : "–"}</td>
                <td>{r.status}</td>
                <td>{r.source === "auto" ? "Automatisk" : "Manuell"}</td>
              </tr>
            ))}
            {!data.length && <tr><td colSpan={7} className="py-3 text-muted-foreground">Inga mätningar än.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
