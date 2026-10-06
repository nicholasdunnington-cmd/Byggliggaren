import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminBingStats } from "@/lib/bing-stats.functions";

type BingStats = {
  generatedAt: string;
  summary: {
    clicks: number;
    impressions: number;
    ctr: number;
    indexedPages: number;
    crawledPages: number;
    blockedUrls: number;
  };
  series: { date: string; clicks: number; impressions: number }[];
  queries: { query: string; clicks: number; impressions: number; position: number }[];
  pages: { url: string; clicks: number; impressions: number; position: number }[];
};

function Stat({ title, value, sub }: { title: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{title}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function BingStatsPanel() {
  const run = useServerFn(adminBingStats);
  const [data, setData] = useState<BingStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData((await run()) as BingStats);
    } catch (e: any) {
      setError(e?.message ?? "Kunde inte hämta Bing-statistik.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Bing-statistik</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Klick, visningar och indexering i Bing (senaste 6 månaderna).
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {loading ? "Hämtar…" : data ? "Uppdatera" : "Hämta statistik"}
        </button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {!data && !loading && !error && (
        <p className="text-sm text-muted-foreground">Tryck på Hämta statistik för att läsa in siffrorna.</p>
      )}

      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat title="Klick i Bing" value={data.summary.clicks} />
            <Stat title="Visningar i Bing" value={data.summary.impressions} />
            <Stat title="Klickfrekvens" value={`${(data.summary.ctr * 100).toFixed(1)} %`} />
            <Stat title="Indexerade sidor" value={data.summary.indexedPages} sub={`${data.summary.crawledPages} genomsökta`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="overflow-x-auto">
              <h3 className="text-sm font-semibold">Topp sökord</h3>
              <table className="mt-2 w-full text-sm">
                <thead className="text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-1.5">Sökord</th>
                    <th className="py-1.5">Visningar</th>
                    <th className="py-1.5">Klick</th>
                    <th className="py-1.5">Position</th>
                  </tr>
                </thead>
                <tbody>
                  {data.queries.length === 0 && (
                    <tr>
                      <td className="py-2 text-muted-foreground" colSpan={4}>
                        Inga sökord ännu.
                      </td>
                    </tr>
                  )}
                  {data.queries.map((q) => (
                    <tr key={q.query} className="border-t border-border">
                      <td className="py-1.5">{q.query}</td>
                      <td className="py-1.5">{q.impressions}</td>
                      <td className="py-1.5">{q.clicks}</td>
                      <td className="py-1.5">{q.position.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto">
              <h3 className="text-sm font-semibold">Topp sidor</h3>
              <table className="mt-2 w-full text-sm">
                <thead className="text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-1.5">Sida</th>
                    <th className="py-1.5">Visningar</th>
                    <th className="py-1.5">Klick</th>
                    <th className="py-1.5">Position</th>
                  </tr>
                </thead>
                <tbody>
                  {data.pages.length === 0 && (
                    <tr>
                      <td className="py-2 text-muted-foreground" colSpan={4}>
                        Inga sidor ännu.
                      </td>
                    </tr>
                  )}
                  {data.pages.map((p) => (
                    <tr key={p.url} className="border-t border-border">
                      <td className="py-1.5">
                        <a href={p.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                          {p.url.replace("https://byggliggaren.com", "") || "/"}
                        </a>
                      </td>
                      <td className="py-1.5">{p.impressions}</td>
                      <td className="py-1.5">{p.clicks}</td>
                      <td className="py-1.5">{p.position.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
