import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminSeoAudit, adminPingIndexNow, type PageAudit, type SeoAudit } from "@/lib/seo-audit.functions";
import { toast } from "sonner";
import { Wrench } from "lucide-react";
import { AutoBlogPanel } from "@/components/admin/AutoBlogPanel";
import { BingStatsPanel } from "@/components/admin/BingStatsPanel";
import { AiQuestionBankPanel } from "@/components/admin/AiQuestionBankPanel";

const SITE = "https://byggliggaren.com";

function pathOf(url: string) {
  return url.replace(SITE, "") || "/";
}

function buildFixPrompt(pages: PageAudit[]): string {
  const list = pages
    .map((p) => `- ${pathOf(p.url)}:\n  ${p.issues.join("\n  ")}`)
    .join("\n");
  return [
    "Åtgärda dessa SEO-brister på byggliggaren.com:",
    "",
    list,
    "",
    "Regler: titel max 60 tecken, metabeskrivning max 160 tecken, minst 400 ord unikt innehåll,",
    "exakt en H1, JSON-LD och canonical ska finnas. Behåll svensk text och befintlig design.",
  ].join("\n");
}

export const Route = createFileRoute("/admin/seo")({
  head: () => ({
    meta: [{ title: "SEO och AI-sök – Byggliggaren Admin" }, { name: "robots", content: "noindex" }],
  }),
  component: SeoPage,
});

function Card({ title, value, sub, warn }: { title: string; value: string | number; sub?: string; warn?: boolean }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{title}</div>
      <div className={`mt-1 text-2xl font-semibold ${warn ? "text-destructive" : ""}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function SeoPage() {
  const run = useServerFn(adminSeoAudit);
  const ping = useServerFn(adminPingIndexNow);
  const [days, setDays] = useState(28);
  const [data, setData] = useState<SeoAudit | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fixing, setFixing] = useState<string | null>(null);

  async function fixInLovable(pages: PageAudit[]) {
    const withIssues = pages.filter((p) => p.issues.length > 0);
    if (withIssues.length === 0) return;
    setFixing(withIssues.length === 1 ? withIssues[0].url : "alla");
    try {
      await navigator.clipboard.writeText(buildFixPrompt(withIssues));
      toast.success(
        withIssues.length === 1
          ? "Åtgärdstext kopierad – klistra in den i Lovable-chatten."
          : `Åtgärdstext för ${withIssues.length} sidor kopierad – klistra in den i Lovable-chatten.`,
      );
      const res = await ping({ data: { urls: withIssues.map((p) => p.url) } });
      toast.success(`SEO-ping skickad för ${res.submitted} sidor (status ${res.status}).`);
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte åtgärda.");
    } finally {
      setFixing(null);
    }
  }

  async function start() {
    setLoading(true);
    setError(null);
    try {
      const res = (await run({ data: { days } })) as SeoAudit;
      setData(res);
    } catch (e: any) {
      setError(e?.message ?? "Kunde inte köra granskningen.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">SEO- och AI-sökgranskning</h1>
          <p className="text-sm text-muted-foreground">
            Granskar varje sida i sitemapen, synligheten i Google och hur väl sajten kan läsas av AI-assistenter.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
          >
            <option value={7}>7 dagar</option>
            <option value={28}>28 dagar</option>
            <option value={90}>90 dagar</option>
          </select>
          <button
            onClick={start}
            disabled={loading}
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {loading ? "Granskar…" : "Kör granskning"}
          </button>
          {data && data.summary.withIssues > 0 && (
            <button
              onClick={() => fixInLovable(data.pages)}
              disabled={fixing !== null}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground disabled:opacity-60"
            >
              <Wrench className="h-3.5 w-3.5" />
              {fixing === "alla" ? "Åtgärdar…" : "Åtgärda alla i Lovable"}
            </button>
          )}
        </div>
      </div>

      <AutoBlogPanel />

      <BingStatsPanel />

      <AiQuestionBankPanel />

      {error && <p className="text-sm text-destructive">{error}</p>}
      {!data && !loading && (
        <p className="text-sm text-muted-foreground">Tryck på Kör granskning för att läsa av hela sajten.</p>
      )}

      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card title="Granskade sidor" value={data.summary.pages} />
            <Card title="Sidor med brister" value={data.summary.withIssues} warn={data.summary.withIssues > 0} />
            <Card title="Klick i Google" value={data.search.available ? data.search.clicks : "–"} sub={`${data.days} dagar`} />
            <Card
              title="Visningar i Google"
              value={data.search.available ? data.search.impressions : "–"}
              sub={data.search.available ? undefined : `Ej tillgänglig (${data.search.reason})`}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card title="Långa titlar (>60)" value={data.summary.longTitles} warn={data.summary.longTitles > 0} />
            <Card
              title="Långa beskrivningar (>160)"
              value={data.summary.longDescriptions}
              warn={data.summary.longDescriptions > 0}
            />
            <Card title="Tunna sidor (<400 ord)" value={data.summary.thin} warn={data.summary.thin > 0} />
            <Card title="Utan strukturerad data" value={data.summary.noJsonLd} warn={data.summary.noJsonLd > 0} />
          </div>

          <section className="rounded-lg border border-border bg-card p-4">
            <h2 className="text-sm font-semibold">AI-sökbarhet</h2>
            <ul className="mt-3 space-y-1.5 text-sm">
              {data.ai.map((c) => (
                <li key={c.label} className="flex items-center justify-between gap-3 border-b border-border/60 py-1 last:border-0">
                  <span className="flex items-center gap-2">
                    <span className={c.ok ? "text-primary" : "text-destructive"}>{c.ok ? "✓" : "✕"}</span>
                    {c.label}
                  </span>
                  <span className="text-muted-foreground">{c.detail}</span>
                </li>
              ))}
            </ul>
          </section>

          {data.search.available && (
            <div className="grid gap-4 lg:grid-cols-2">
              <section className="rounded-lg border border-border bg-card p-4 overflow-x-auto">
                <h2 className="text-sm font-semibold">Sökord med många visningar men låg klickfrekvens</h2>
                <p className="mt-1 text-xs text-muted-foreground">Skärp titel och beskrivning för dessa sidor.</p>
                <table className="mt-3 w-full text-sm">
                  <thead className="text-left text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="py-1.5">Sökord</th>
                      <th className="py-1.5">Visningar</th>
                      <th className="py-1.5">CTR</th>
                      <th className="py-1.5">Position</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.search.lowCtr.length === 0 && (
                      <tr>
                        <td className="py-2 text-muted-foreground" colSpan={4}>
                          Inga sådana sökord.
                        </td>
                      </tr>
                    )}
                    {data.search.lowCtr.map((r) => (
                      <tr key={r.keys[0]} className="border-t border-border">
                        <td className="py-1.5">{r.keys[0]}</td>
                        <td className="py-1.5">{r.impressions}</td>
                        <td className="py-1.5">{(r.ctr * 100).toFixed(1)} %</td>
                        <td className="py-1.5">{r.position.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section className="rounded-lg border border-border bg-card p-4 overflow-x-auto">
                <h2 className="text-sm font-semibold">Nära toppen (position 4–20)</h2>
                <p className="mt-1 text-xs text-muted-foreground">Här ger extra innehåll snabbast effekt.</p>
                <table className="mt-3 w-full text-sm">
                  <thead className="text-left text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="py-1.5">Sökord</th>
                      <th className="py-1.5">Visningar</th>
                      <th className="py-1.5">Klick</th>
                      <th className="py-1.5">Position</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.search.nearlyTop.length === 0 && (
                      <tr>
                        <td className="py-2 text-muted-foreground" colSpan={4}>
                          Inga sökord i det spannet.
                        </td>
                      </tr>
                    )}
                    {data.search.nearlyTop.map((r) => (
                      <tr key={r.keys[0]} className="border-t border-border">
                        <td className="py-1.5">{r.keys[0]}</td>
                        <td className="py-1.5">{r.impressions}</td>
                        <td className="py-1.5">{r.clicks}</td>
                        <td className="py-1.5">{r.position.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          )}

          <section className="rounded-lg border border-border bg-card p-4 overflow-x-auto">
            <h2 className="text-sm font-semibold">Sidor och brister</h2>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-1.5">Sida</th>
                  <th className="py-1.5">Titel</th>
                  <th className="py-1.5">Beskr.</th>
                  <th className="py-1.5">Ord</th>
                  <th className="py-1.5">Brister</th>
                </tr>
              </thead>
              <tbody>
                {data.pages.map((p) => (
                  <tr key={p.url} className="border-t border-border align-top">
                    <td className="py-1.5">
                      <a href={p.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                        {p.url.replace("https://byggliggaren.com", "") || "/"}
                      </a>
                    </td>
                    <td className="py-1.5">{p.titleLength}</td>
                    <td className="py-1.5">{p.descriptionLength}</td>
                    <td className="py-1.5">{p.words}</td>
                    <td className="py-1.5">
                      {p.issues.length === 0 ? (
                        <span className="text-muted-foreground">Inga</span>
                      ) : (
                        <div className="space-y-1.5">
                          <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                            {p.issues.map((i) => (
                              <li key={i}>{i}</li>
                            ))}
                          </ul>
                          <button
                            onClick={() => fixInLovable([p])}
                            disabled={fixing !== null}
                            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-primary hover:bg-muted disabled:opacity-60"
                          >
                            <Wrench className="h-3 w-3" />
                            {fixing === p.url ? "Åtgärdar…" : "Åtgärda i Lovable"}
                          </button>
                        </div>
                      )}
                    </td>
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
