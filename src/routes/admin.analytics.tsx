import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { adminAnalytics } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/analytics")({
  component: AdminAnalytics,
});

type View = { path: string; session_id: string; visitor_id: string; referrer: string | null; user_agent: string | null; ts: string };
type Evt = { path: string; event_name: string; target: string | null; session_id: string; visitor_id: string; ts: string; meta: any };

function detectDevice(ua: string | null): string {
  if (!ua) return "Okänd";
  if (/Mobile|Android|iPhone/i.test(ua)) return "Mobil";
  if (/iPad|Tablet/i.test(ua)) return "Surfplatta";
  return "Desktop";
}

function detectBrowser(ua: string | null): string {
  if (!ua) return "Okänd";
  if (/Edg\//.test(ua)) return "Edge";
  if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) return "Chrome";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return "Safari";
  return "Annat";
}

function refSource(r: string | null): string {
  if (!r) return "Direkt";
  try {
    return new URL(r).hostname.replace(/^www\./, "");
  } catch {
    return "Annat";
  }
}

function AdminAnalytics() {
  const [days, setDays] = useState(7);
  const fn = useServerFn(adminAnalytics);
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "analytics", days],
    queryFn: () => fn({ data: { days } }),
  });

  const views: View[] = data?.views ?? [];
  const events: Evt[] = data?.events ?? [];

  const stats = useMemo(() => {
    const sessions = new Set(views.map((v) => v.session_id));
    const visitors = new Set(views.map((v) => v.visitor_id));
    const byPath = new Map<string, number>();
    const byRef = new Map<string, number>();
    const byDevice = new Map<string, number>();
    const byBrowser = new Map<string, number>();
    const byDay = new Map<string, number>();
    views.forEach((v) => {
      byPath.set(v.path, (byPath.get(v.path) ?? 0) + 1);
      const r = refSource(v.referrer);
      byRef.set(r, (byRef.get(r) ?? 0) + 1);
      const d = detectDevice(v.user_agent);
      byDevice.set(d, (byDevice.get(d) ?? 0) + 1);
      const b = detectBrowser(v.user_agent);
      byBrowser.set(b, (byBrowser.get(b) ?? 0) + 1);
      const day = v.ts.slice(0, 10);
      byDay.set(day, (byDay.get(day) ?? 0) + 1);
    });

    // session flows (path sequences)
    const bySession = new Map<string, View[]>();
    views.forEach((v) => {
      const arr = bySession.get(v.session_id) ?? [];
      arr.push(v);
      bySession.set(v.session_id, arr);
    });
    const flows: { path: string; count: number }[] = [];
    const flowMap = new Map<string, number>();
    bySession.forEach((arr) => {
      const ordered = [...arr].sort((a, b) => a.ts.localeCompare(b.ts));
      const key = ordered.map((v) => v.path).join(" → ");
      flowMap.set(key, (flowMap.get(key) ?? 0) + 1);
    });
    flowMap.forEach((count, path) => flows.push({ path, count }));
    flows.sort((a, b) => b.count - a.count);

    const clicks = events.filter((e) => e.event_name === "click");
    const clickMap = new Map<string, number>();
    clicks.forEach((c) => {
      const k = `${c.path}  ·  ${c.target ?? "?"}`;
      clickMap.set(k, (clickMap.get(k) ?? 0) + 1);
    });

    const sortDesc = (m: Map<string, number>) =>
      [...m.entries()].sort((a, b) => b[1] - a[1]);

    return {
      pageViews: views.length,
      sessions: sessions.size,
      visitors: visitors.size,
      avgPerSession: sessions.size ? (views.length / sessions.size).toFixed(1) : "0",
      paths: sortDesc(byPath),
      refs: sortDesc(byRef),
      devices: sortDesc(byDevice),
      browsers: sortDesc(byBrowser),
      days: [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])),
      flows: flows.slice(0, 15),
      clicks: sortDesc(clickMap).slice(0, 20),
    };
  }, [views, events]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Besökare</h1>
          <p className="text-sm text-muted-foreground mt-1">Hur folk hittar och rör sig på sidan.</p>
        </div>
        <div className="flex items-center gap-1 text-sm border border-border rounded-md bg-card p-1">
          {[1, 7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-2.5 py-1 rounded ${days === d ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {d === 1 ? "24h" : `${d} dgr`}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat label="Sidvisningar" value={stats.pageViews} />
            <Stat label="Sessioner" value={stats.sessions} />
            <Stat label="Unika besökare" value={stats.visitors} />
            <Stat label="Sidor / session" value={stats.avgPerSession} />
          </div>

          <Section title="Per dag">
            <BarList rows={stats.days.map(([k, v]) => [k, v])} />
          </Section>

          <div className="grid md:grid-cols-2 gap-4">
            <Section title="Mest besökta sidor">
              <BarList rows={stats.paths.slice(0, 12)} />
            </Section>
            <Section title="Trafikkällor">
              <BarList rows={stats.refs.slice(0, 12)} />
            </Section>
            <Section title="Enheter">
              <BarList rows={stats.devices} />
            </Section>
            <Section title="Webbläsare">
              <BarList rows={stats.browsers} />
            </Section>
          </div>

          <Section title="Vanligaste besökarflöden">
            <ul className="divide-y divide-border">
              {stats.flows.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">Ingen data</li>}
              {stats.flows.map(({ path, count }) => (
                <li key={path} className="px-4 py-2.5 text-sm flex items-center justify-between gap-3">
                  <span className="truncate font-mono text-xs">{path}</span>
                  <span className="text-muted-foreground tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Mest klickade knappar/länkar">
            <ul className="divide-y divide-border">
              {stats.clicks.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">Ingen data</li>}
              {stats.clicks.map(([k, v]) => (
                <li key={k} className="px-4 py-2.5 text-sm flex items-center justify-between gap-3">
                  <span className="truncate">{k}</span>
                  <span className="text-muted-foreground tabular-nums">{v}</span>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="border border-border rounded-md bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold mt-0.5">{value}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-md bg-card overflow-hidden">
      <div className="px-4 py-2.5 border-b border-border text-sm font-medium">{title}</div>
      {children}
    </div>
  );
}

function BarList({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, v]) => v));
  if (rows.length === 0) return <p className="px-4 py-3 text-sm text-muted-foreground">Ingen data</p>;
  return (
    <ul className="divide-y divide-border">
      {rows.map(([k, v]) => (
        <li key={k} className="px-4 py-2">
          <div className="flex items-center justify-between text-sm gap-3">
            <span className="truncate">{k}</span>
            <span className="text-muted-foreground tabular-nums text-xs">{v}</span>
          </div>
          <div className="mt-1 h-1.5 bg-surface rounded overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${(v / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
