import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ExternalLink, Loader2, ShieldCheck, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminBrandRiskList, adminBrandRiskScan } from "@/lib/brand-risk.functions";

const LOVABLE_URL = "https://lovable.dev/projects/ca279a98-57d0-4a6f-8a70-6bae21c10c38";
const MANUAL_PATH = "/anvandarmanual.pdf";
type Site = "byggliggaren" | "pizzaregistret" | "restaurangboken";
type Severity = "red" | "yellow" | "green";
type Category = "brands" | "id06" | "claims" | "privacy";
type Finding = { category: Category; severity: Severity; rule: string; label: string; match: string; snippet: string; advice: string; count: number };
type Page = { path: string; status: number; error?: string; findings: Finding[] };
type Group = Finding & { key: string; paths: string[]; total: number };

const SITES: { id: Site; label: string; domain: string }[] = [
  { id: "byggliggaren", label: "Byggliggaren", domain: "byggliggaren.com" },
  { id: "pizzaregistret", label: "Pizzaregistret", domain: "pizzaregistret.se" },
  { id: "restaurangboken", label: "Restaurangboken", domain: "restaurangboken.se" },
];
const CATEGORIES: { id: Category; title: string; intro: string }[] = [
  { id: "brands", title: "Andra varumärken", intro: "Alla omnämnanden av andra företag och varumärken. Konkurrenter är röda, partner och plattformar gröna." },
  { id: "id06", title: "ID06", intro: "Säljargument, antydda kopplingar och kravformuleringar om ID06." },
  { id: "claims", title: "Påståenden om vår tjänst", intro: "Formuleringar som kan vara felaktiga eller svåra att styrka, t.ex. godkännanden, garantier, rankningar och priser." },
  { id: "privacy", title: "Personuppgifter och kunder", intro: "Personnummer, mejladresser, telefonnummer och namn på registrerade personer eller kunder som syns publikt – även i användarhandboken." },
];
const RANK: Record<Severity, number> = { red: 0, yellow: 1, green: 2 };
const SEV_LABEL: Record<Severity, string> = { red: "Hög risk", yellow: "Bör granskas", green: "Låg risk" };

export const Route = createFileRoute("/admin/varumarken")({
  head: () => ({ meta: [{ title: "Varumärkes- och integritetsrisk – Byggliggaren Admin" }, { name: "robots", content: "noindex" }] }),
  component: BrandRiskPage,
});

function RiskDot({ severity, withLabel = false }: { severity: Severity; withLabel?: boolean }) {
  const color = severity === "red" ? "bg-destructive" : severity === "yellow" ? "bg-warning" : "bg-success";
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <span className={`h-3 w-3 rounded-full ${color}`} aria-hidden="true" />
      <span className={withLabel ? "text-xs text-muted-foreground" : "sr-only"}>{SEV_LABEL[severity]}</span>
    </span>
  );
}

function pageLabel(path: string) { return path === MANUAL_PATH ? "Användarhandbok (PDF)" : path; }

function buildPrompt(domain: string, groups: Group[]) {
  const lines = groups.map((g) => [
    `- [${SEV_LABEL[g.severity]}] ${g.label}: "${g.match}"`,
    `  Var: ${g.paths.map(pageLabel).join(", ")}`,
    `  Sammanhang: ${g.snippet}`,
    `  Förslag: ${g.advice}`,
  ].join("\n"));
  return [
    `Åtgärda följande på ${domain} (från Varumärkes- och integritetsrisk i superadmin):`,
    "",
    ...lines,
    "",
    "Regler: Byggliggaren nämner aldrig konkurrenter. ID06 förklaras bara sakligt och används aldrig som säljargument – och nämns inte alls på Pizzaregistret eller Restaurangboken. Skriv \"möter Skatteverkets krav\", aldrig \"godkänd av Skatteverket\". Visa inga verkliga personuppgifter eller kunder utan godkännande; använd påhittade exempel och maskerade personnummer. Gäller det användarhandboken: uppdatera PDF:en och skapa om handbokens söktext. Ändra bara berörd text och behåll design och övriga sajter oförändrade.",
  ].join("\n");
}

function BrandRiskPage() {
  const list = useServerFn(adminBrandRiskList);
  const scan = useServerFn(adminBrandRiskScan);
  const [site, setSite] = useState<Site>("byggliggaren");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [pages, setPages] = useState<Page[] | null>(null);
  const [scannedAt, setScannedAt] = useState<Date | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [showGreen, setShowGreen] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const siteInfo = SITES.find((s) => s.id === site)!;
  const origin = `https://${siteInfo.domain}`;

  async function start() {
    setRunning(true); setPages(null); setWarning(null); setProgress({ done: 0, total: 0 });
    try {
      const res = await list({ data: { site } });
      if (res.error) setWarning(res.error);
      const paths = res.paths;
      setProgress({ done: 0, total: paths.length });
      const batches: string[][] = [];
      for (let i = 0; i < paths.length; i += 12) batches.push(paths.slice(i, i + 12));
      const collected: Page[] = [];
      let next = 0;
      await Promise.all([0, 1].map(async () => {
        while (next < batches.length) {
          const batch = batches[next++];
          try {
            const r = await scan({ data: { site, paths: batch } });
            collected.push(...(r.pages as Page[]));
            if (r.privacyError) setWarning(`Registrerade uppgifter kunde inte läsas: ${r.privacyError}`);
          } catch (e) {
            collected.push(...batch.map((path) => ({ path, status: 0, error: e instanceof Error ? e.message : "Fel", findings: [] })));
          }
          setProgress((p) => ({ ...p, done: Math.min(p.total, p.done + batch.length) }));
        }
      }));
      setPages(collected);
      setScannedAt(new Date());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Genomsökningen misslyckades");
    } finally {
      setRunning(false);
    }
  }

  const groups = useMemo(() => {
    const map = new Map<string, Group>();
    for (const p of pages ?? []) for (const f of p.findings) {
      const key = `${f.category}|${f.rule}|${f.match.toLowerCase().replace(/\s+/g, " ")}|${f.severity}`;
      const g = map.get(key);
      if (g) { if (!g.paths.includes(p.path)) g.paths.push(p.path); g.total += f.count; }
      else map.set(key, { ...f, key, paths: [p.path], total: f.count });
    }
    return [...map.values()].sort((a, b) => RANK[a.severity] - RANK[b.severity] || b.paths.length - a.paths.length);
  }, [pages]);
  const failed = (pages ?? []).filter((p) => p.status !== 200);

  function fix(selected: Group[]) {
    if (selected.length === 0) { toast.info("Inget att åtgärda."); return; }
    const prompt = buildPrompt(siteInfo.domain, selected);
    void navigator.clipboard.writeText(prompt)
      .then(() => toast.success("Åtgärdstexten är kopierad – klistra in den i Lovable-chatten."))
      .catch(() => toast.error("Kunde inte kopiera texten automatiskt."));
    window.open(LOVABLE_URL, "_blank", "noopener");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Varumärkes- och integritetsrisk</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Söker igenom alla publicerade sidor, AI-informationen och användarhandboken efter andra varumärken, riskfyllda ID06-uttryck, påståenden om tjänsten och exponerade personuppgifter. Demoprojekt som ägs av superadmin räknas inte som verkliga kunder.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {SITES.map((s) => (
          <Button key={s.id} size="sm" variant={site === s.id ? "default" : "outline"} disabled={running} onClick={() => { setSite(s.id); setPages(null); }}>{s.label}</Button>
        ))}
        <Button onClick={() => void start()} disabled={running} className="sm:ml-auto">
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          {running ? `Söker… ${progress.done}/${progress.total || "?"}` : "Starta genomsökning"}
        </Button>
      </div>
      {running && progress.total > 0 && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progress.done} aria-valuemax={progress.total}>
          <div className="h-full bg-primary transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
        </div>
      )}
      {warning && <p className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">{warning}</p>}
      {!pages && !running && <p className="text-sm text-muted-foreground">Välj sajt och tryck Starta genomsökning. Den publicerade versionen granskas – ändringar syns här först efter publicering.</p>}

      {pages && (
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>{pages.length} sidor granskade på {siteInfo.domain}{scannedAt ? ` · ${scannedAt.toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" })}` : ""}</span>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={showGreen} onChange={(e) => setShowGreen(e.target.checked)} />Visa gröna (låg risk)</label>
            <Button size="sm" variant="outline" className="sm:ml-auto" onClick={() => fix(groups.filter((g) => g.severity !== "green"))}>
              <ExternalLink className="h-4 w-4" />Åtgärda alla röda och gula i Lovable
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((c) => {
              const items = groups.filter((g) => g.category === c.id);
              const red = items.filter((g) => g.severity === "red").length;
              const yellow = items.filter((g) => g.severity === "yellow").length;
              const worst: Severity = red ? "red" : yellow ? "yellow" : "green";
              return (
                <a key={c.id} href={`#risk-${c.id}`} className="rounded-lg border border-border bg-card p-4 hover:border-primary/40">
                  <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium">{c.title}</span><RiskDot severity={worst} withLabel /></div>
                  <div className="mt-2 text-xs text-muted-foreground">{red} röda · {yellow} gula · {items.length - red - yellow} gröna</div>
                </a>
              );
            })}
          </div>

          {CATEGORIES.map((c) => {
            const items = groups.filter((g) => g.category === c.id && (showGreen || g.severity !== "green"));
            const hiddenGreen = groups.filter((g) => g.category === c.id && g.severity === "green").length;
            return (
              <section key={c.id} id={`risk-${c.id}`} className="space-y-2">
                <h2 className="text-lg font-semibold">{c.title}</h2>
                <p className="text-sm text-muted-foreground">{c.intro}</p>
                {items.length === 0 ? (
                  <p className="flex items-center gap-2 rounded-md border border-border bg-card p-3 text-sm"><RiskDot severity="green" />Inga {showGreen ? "" : "röda eller gula "}fynd.{!showGreen && hiddenGreen > 0 ? ` ${hiddenGreen} gröna dolda.` : ""}</p>
                ) : (
                  <ul className="divide-y divide-border rounded-md border border-border bg-card">
                    {items.map((g) => (
                      <li key={g.key} className="p-3">
                        <div className="flex items-start gap-3">
                          <span className="mt-1"><RiskDot severity={g.severity} /></span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline gap-x-2">
                              <span className="font-medium">{g.label}</span>
                              <span className="break-all text-sm text-muted-foreground">”{g.match}”</span>
                              <span className="text-xs text-muted-foreground">{SEV_LABEL[g.severity]} · {g.paths.length} {g.paths.length === 1 ? "sida" : "sidor"}</span>
                            </div>
                            <p className="mt-1 break-words text-xs text-muted-foreground">{g.snippet}</p>
                            <p className="mt-1 text-xs">{g.advice}</p>
                            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                              {(open === g.key ? g.paths : g.paths.slice(0, 3)).map((p) => (
                                <a key={p} href={`${origin}${p}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline break-all">{pageLabel(p)}<ExternalLink className="h-3 w-3" /></a>
                              ))}
                              {g.paths.length > 3 && (
                                <button type="button" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground" onClick={() => setOpen(open === g.key ? null : g.key)} aria-expanded={open === g.key}>
                                  {open === g.key ? "Visa färre" : `+${g.paths.length - 3} fler`}<ChevronDown className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          {g.severity !== "green" && (
                            <Button size="sm" variant="outline" className="shrink-0" onClick={() => fix([g])}><ExternalLink className="h-4 w-4" /><span className="hidden sm:inline">Åtgärda i Lovable</span><span className="sm:hidden">Åtgärda</span></Button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}

          {failed.length > 0 && (
            <section className="space-y-1 text-sm">
              <h2 className="font-semibold">Kunde inte läsas ({failed.length})</h2>
              <ul className="text-xs text-muted-foreground">{failed.map((p) => <li key={p.path} className="break-all">{pageLabel(p.path)} – {p.error ?? `HTTP ${p.status}`}</li>)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
