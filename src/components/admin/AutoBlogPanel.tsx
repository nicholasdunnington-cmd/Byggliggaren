import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  adminAutoBlogOverview,
  adminAutoBlogSettings,
  adminAutoBlogPublishNow,
  adminAutoBlogKeyword,
  adminAutoBlogStatus,
} from "@/lib/auto-blog.functions";

const INDUSTRY: Record<string, string> = {
  bygg: "Bygg",
  restaurang: "Restaurang",
  frisor: "Frisör",
  fordonsservice: "Fordonsservice",
  tvatteri: "Tvätteri",
  livsmedelsgrossist: "Grossist",
};

export function AutoBlogPanel() {
  const load = useServerFn(adminAutoBlogOverview);
  const save = useServerFn(adminAutoBlogSettings);
  const publish = useServerFn(adminAutoBlogPublishNow);
  const kw = useServerFn(adminAutoBlogKeyword);
  const setStatus = useServerFn(adminAutoBlogStatus);
  const [data, setData] = useState<Awaited<ReturnType<typeof load>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [newKw, setNewKw] = useState("");
  const [site, setSite] = useState<"byggliggaren" | "personalloggen">("byggliggaren");
  const host = site === "personalloggen" ? "https://restaurangboken.se" : "";

  const refresh = () => load({ data: { site } }).then(setData).catch((e) => toast.error(e?.message ?? "Kunde inte läsa"));
  useEffect(() => {
    setData(null);
    refresh();
  }, [site]);

  if (!data) return <section className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">Laddar automatisk blogg…</section>;
  const unused = data.keywords.filter((k) => !k.used_at);

  return (
    <section className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold">Automatisk blogg</h2>
          <div className="mt-2 flex gap-1.5">
            {([["byggliggaren", "Byggliggaren"], ["personalloggen", "Restaurangboken"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setSite(k)} className={`rounded-full border px-2.5 py-0.5 text-xs ${site === k ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{l}</button>
            ))}
            <Link to="/admin/entreprenadkoll" className="rounded-full border border-border px-2.5 py-0.5 text-xs">Entreprenadkoll</Link>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Entreprenadkoll har en egen redaktionell blogg, inte automatisk publicering.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Skriver och publicerar ett nytt inlägg utifrån sökord, alla branscher, och pingar Google och Bing. Körs 07:00.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={data.settings.enabled}
              onChange={async (e) => {
                await save({ data: { ...data.settings, enabled: e.target.checked, site } });
                refresh();
              }}
            />
            På
          </label>
          <select
            value={data.settings.intervalDays}
            onChange={async (e) => {
              await save({ data: { ...data.settings, intervalDays: Number(e.target.value), site } });
              refresh();
            }}
            className="rounded-md border border-border bg-background px-2 py-1 text-sm"
          >
            {[1, 2, 3, 7].map((d) => (
              <option key={d} value={d}>{d === 1 ? "Varje dag" : `Var ${d}:e dag`}</option>
            ))}
          </select>
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const r: any = await publish({ data: { site } });
                toast.success(`Publicerat: ${r.url} (${r.ping})`);
                refresh();
              } catch (e: any) {
                toast.error(e?.message ?? "Kunde inte publicera");
              } finally {
                setBusy(false);
              }
            }}
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {busy ? "Skriver… (ca 1 min)" : "Publicera ett nu"}
          </button>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase text-muted-foreground">Sökord i kö ({unused.length})</h3>
        <p className="mt-1 text-xs text-muted-foreground">Dina egna sökord går först, sedan sökord där ni syns i Google men inte ligger högt, sedan startlistan.</p>
        <form
          className="mt-2 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newKw.trim()) return;
            await kw({ data: { action: "add", keyword: newKw, site } });
            setNewKw("");
            refresh();
          }}
        >
          <input
            value={newKw}
            onChange={(e) => setNewKw(e.target.value)}
            placeholder="t.ex. personalliggare sushirestaurang"
            className="flex-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-sm"
          />
          <button className="rounded-md border border-border px-3 py-1.5 text-sm">Lägg till</button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {unused.map((k) => (
            <span key={k.id} className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs">
              {k.source === "manual" && <span className="text-accent">★</span>}
              {k.keyword}
              <button
                onClick={async () => {
                  await kw({ data: { action: "delete", id: k.id, site } });
                  refresh();
                }}
                className="text-muted-foreground hover:text-destructive"
                aria-label="Ta bort"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <h3 className="text-xs font-semibold uppercase text-muted-foreground">Publicerade automatiskt</h3>
        <table className="mt-2 w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-1.5">Datum</th>
              <th className="py-1.5">Inlägg</th>
              <th className="py-1.5">Sökord</th>
              <th className="py-1.5">Bransch</th>
              <th className="py-1.5">Ping</th>
              <th className="py-1.5"></th>
            </tr>
          </thead>
          <tbody>
            {data.posts.length === 0 && (
              <tr><td colSpan={6} className="py-2 text-muted-foreground">Inga ännu.</td></tr>
            )}
            {data.posts.map((p) => (
              <tr key={p.slug} className="border-t border-border align-top">
                <td className="py-1.5 whitespace-nowrap">{p.published_at}</td>
                <td className="py-1.5">
                  <a href={`${host}/blogg/${p.slug}`} target="_blank" rel="noreferrer" className="text-primary hover:underline">{p.title}</a>
                </td>
                <td className="py-1.5 text-muted-foreground">{p.keyword}</td>
                <td className="py-1.5">{INDUSTRY[p.industry] ?? p.industry}</td>
                <td className="py-1.5 text-xs text-muted-foreground">{p.ping_status ?? "–"}</td>
                <td className="py-1.5">
                  <button
                    onClick={async () => {
                      await setStatus({ data: { slug: p.slug, status: p.status === "published" ? "hidden" : "published" } });
                      refresh();
                    }}
                    className="text-xs text-primary hover:underline"
                  >
                    {p.status === "published" ? "Dölj" : "Visa igen"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
