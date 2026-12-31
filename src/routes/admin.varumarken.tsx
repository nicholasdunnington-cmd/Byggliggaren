import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink, Loader2, ShieldCheck, ChevronDown } from "lucide-react";
import { loadBrandRiskResults, saveBrandRiskResults, siteVerdict, countBySeverity, openRiskGroups, riskAcceptanceId } from "@/lib/brand-risk-summary";
import { Button } from "@/components/ui/button";
import { adminBrandRiskList, adminBrandRiskScan, adminBrandRiskAccepted, adminBrandRiskAccept } from "@/lib/brand-risk.functions";

const LOVABLE_URL = "https://lovable.dev/projects/ca279a98-57d0-4a6f-8a70-6bae21c10c38";
const MANUAL_PATH = "/anvandarmanual.pdf";
type Site = "byggliggaren" | "entreprenadkoll" | "restaurangboken";
type Severity = "red" | "yellow" | "green";
type Category = "brands" | "id06" | "claims" | "privacy";
type Finding = { category: Category; severity: Severity; rule: string; label: string; match: string; snippet: string; advice: string; count: number };
type Page = { path: string; status: number; error?: string; findings: Finding[] };
type Group = Finding & { key: string; paths: string[]; total: number };
type SiteResult = { scannedAt: string; pageCount: number; groups: Group[]; failed: { path: string; reason: string }[]; warning: string | null };
type Results = Partial<Record<Site, SiteResult>>;

const SITES: { id: Site; label: string; domain: string }[] = [
  { id: "byggliggaren", label: "Byggliggaren", domain: "byggliggaren.com" },
  { id: "restaurangboken", label: "Restaurangboken", domain: "restaurangboken.se" },
  { id: "entreprenadkoll", label: "Entreprenadkoll", domain: "entreprenadkoll.se" },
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
  head: () => ({ meta: [{ title: "Varumärkes- och integritetsrisk – Superadmin" }, { name: "robots", content: "noindex" }] }),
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
    "Regler: Byggliggaren nämner aldrig konkurrenter. ID06 förklaras bara sakligt och används aldrig som säljargument – och nämns inte alls på Entreprenadkoll eller Restaurangboken. Skriv \"möter Skatteverkets krav\", aldrig \"godkänd av Skatteverket\". Visa inga verkliga personuppgifter eller kunder utan godkännande; använd påhittade exempel och maskerade personnummer. Gäller det användarhandboken: uppdatera PDF:en och skapa om handbokens söktext. Ändra bara berörd text och behåll design och övriga sajter oförändrade.",
  ].join("\n");
}

function groupFindings(pages: Page[]): Group[] {
  const map = new Map<string, Group>();
  for (const p of pages) for (const f of p.findings) {
    const key = `${f.category}|${f.rule}|${f.match.toLowerCase().replace(/\s+/g, " ")}|${f.severity}`;
    const g = map.get(key);
    if (g) { if (!g.paths.includes(p.path)) g.paths.push(p.path); g.total += f.count; }
    else map.set(key, { ...f, key, paths: [p.path], total: f.count });
  }
  return [...map.values()].sort((a, b) => RANK[a.severity] - RANK[b.severity] || b.paths.length - a.paths.length);
}
const CATEGORY_TITLE = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.title])) as Record<Category, string>;
const timeFmt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short", timeStyle: "short" });

function BrandRiskPage() {
  const list = useServerFn(adminBrandRiskList);
  const scan = useServerFn(adminBrandRiskScan);
  const getAccepted = useServerFn(adminBrandRiskAccepted);
  const acceptRisk = useServerFn(adminBrandRiskAccept);
  const queryClient = useQueryClient();
  const acceptedQuery = useQuery({ queryKey: ["brand-risk-accepted"], queryFn: () => getAccepted() });
  const accepted = acceptedQuery.data ?? [];
  const acceptance = useMutation({
    mutationFn: acceptRisk,
    onSuccess: (result) => {
      queryClient.setQueryData<string[]>(["brand-risk-accepted"], (prev = []) => result.accepted
        ? [...new Set([...prev, result.id])] : prev.filter((id) => id !== result.id));
      void queryClient.invalidateQueries({ queryKey: ["brand-risk-accepted"] });
      toast.success(result.accepted ? "Risken är accepterad och dold." : "Iakttagelsen visas igen.");
    },
    onError: () => toast.error("Kunde inte spara riskbeslutet. Försök igen."),
  });
  const [results, setResults] = useState<Results>({});
  const [running, setRunning] = useState<Site | null>(null);
  const [queued, setQueued] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { setResults(loadBrandRiskResults() as Results); }, []);

  async function scanSite(site: Site): Promise<SiteResult> {
    setRunning(site); setProgress({ done: 0, total: 0 });
    let warning: string | null = null;
    const res = await list({ data: { site } });
    if (res.error) warning = res.error;
    const paths = res.paths;
    setProgress({ done: 0, total: paths.length });
    const batches: string[][] = [];
    for (let i = 0; i < paths.length; i += 12) batches.push(paths.slice(i, i + 12));
    const collected: Page[] = [];
    let next = 0;
    await Promise.all([0, 1].map(async () => {
      while (next < batches.length) {
        const batch = batches[next++] ?? [];
        try {
          const r = await scan({ data: { site, paths: batch } });
          collected.push(...(r.pages as Page[]));
          if (r.privacyError) warning = `Registrerade uppgifter kunde inte läsas: ${r.privacyError}`;
        } catch (e) {
          collected.push(...batch.map((path) => ({ path, status: 0, error: e instanceof Error ? e.message : "Fel", findings: [] })));
        }
        setProgress((p) => ({ ...p, done: Math.min(p.total, p.done + batch.length) }));
      }
    }));
    return {
      scannedAt: new Date().toISOString(), pageCount: collected.length, groups: groupFindings(collected), warning,
      failed: collected.filter((p) => p.status !== 200).map((p) => ({ path: p.path, reason: p.error ?? `HTTP ${p.status}` })),
    };
  }

  async function start(sites: Site[]) {
    if (running) return;
    setQueued(sites.length > 1);
    try {
      for (const site of sites) {
        try {
          const result = await scanSite(site);
          setResults((prev) => { const nextResults = { ...prev, [site]: result }; saveBrandRiskResults(nextResults); return nextResults; });
        } catch (e) {
          toast.error(`${SITES.find((s) => s.id === site)?.label}: ${e instanceof Error ? e.message : "Kontrollen misslyckades"}`);
        }
      }
    } finally {
      setRunning(null); setQueued(false);
    }
  }

  function fix(site: Site, selected: Group[]) {
    if (selected.length === 0) { toast.info("Inget att åtgärda."); return; }
    const prompt = buildPrompt(SITES.find((s) => s.id === site)?.domain ?? site, selected);
    void navigator.clipboard.writeText(prompt)
      .then(() => toast.success("Åtgärdstexten är kopierad – klistra in den i Lovable-chatten."))
      .catch(() => toast.error("Kunde inte kopiera texten automatiskt."));
    window.open(LOVABLE_URL, "_blank", "noopener");
  }

  const all = SITES.flatMap((s) => openRiskGroups(s.id, results[s.id]?.groups ?? [], accepted).map((g) => ({ ...g, site: s })));
  const acceptedGroups = SITES.flatMap((s) => (results[s.id]?.groups ?? [])
    .filter((g) => accepted.includes(riskAcceptanceId(s.id, g.key))).map((g) => ({ ...g, site: s })));
  const bySeverity = (severity: Severity) => all.filter((g) => g.severity === severity);
  const red = bySeverity("red"), yellow = bySeverity("yellow"), green = bySeverity("green");
  const anyResult = SITES.some((s) => results[s.id]);
  const failed = SITES.flatMap((s) => (results[s.id]?.failed ?? []).map((f) => ({ ...f, site: s })));
  const warnings = SITES.flatMap((s) => (results[s.id]?.warning ? [`${s.label}: ${results[s.id]?.warning}`] : []));

  const renderList = (items: typeof all, isAccepted = false) => (
    <ul className="divide-y divide-border rounded-md border border-border bg-card">
      {items.map((g) => {
        const id = `${g.site.id}|${g.key}`;
        return (
          <li key={id} className="p-3">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 sm:flex sm:items-start">
              <span className="mt-1"><RiskDot severity={g.severity} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{g.site.label} · {CATEGORY_TITLE[g.category]}</p>
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium">{g.label}</span>
                  <span className="break-all text-sm text-muted-foreground">”{g.match}”</span>
                  <span className="text-xs text-muted-foreground">{g.paths.length} {g.paths.length === 1 ? "sida" : "sidor"}</span>
                </div>
                <p className="mt-1 break-words text-xs text-muted-foreground">{g.snippet}</p>
                <p className="mt-1 text-sm">{g.advice}</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  {(open === id ? g.paths : g.paths.slice(0, 3)).map((p) => (
                    <a key={p} href={`https://${g.site.domain}${p}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-primary hover:underline">{pageLabel(p)}<ExternalLink className="h-3 w-3" /></a>
                  ))}
                  {g.paths.length > 3 && (
                    <button type="button" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground" onClick={() => setOpen(open === id ? null : id)} aria-expanded={open === id}>
                      {open === id ? "Visa färre" : `+${g.paths.length - 3} fler`}<ChevronDown className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="col-start-2 flex flex-wrap gap-2 sm:shrink-0 sm:flex-col">
              {!isAccepted && g.severity !== "green" && (
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => fix(g.site.id, [g])}><ExternalLink className="h-4 w-4" />Åtgärda</Button>
              )}
              <Button size="sm" variant="outline" disabled={acceptance.isPending || !acceptedQuery.isSuccess}
                onClick={() => acceptance.mutate({ data: { site: g.site.id, key: g.key, accepted: !isAccepted } })}>
                {isAccepted ? "Visa igen" : "Acceptera risk"}
              </Button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Varumärkesrisk</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Kontrollerar de publicerade sidorna, AI-informationen och användarhandboken: andra varumärken, ID06-uttryck, påståenden om tjänsten och synliga personuppgifter.
          </p>
        </div>
        <Button onClick={() => void start(SITES.map((s) => s.id))} disabled={!!running}>
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          Kontrollera alla tre sajter
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {SITES.map((s) => {
          const r = results[s.id];
          const groups = openRiskGroups(s.id, r?.groups ?? [], accepted);
          const counts = countBySeverity(groups);
          const verdict = r ? siteVerdict(counts) : null;
          const isRunning = running === s.id;
          return (
            <section key={s.id} aria-label={s.label} className="rounded-md border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-semibold">{s.label}</h2>
                  <p className="truncate text-xs text-muted-foreground">{s.domain}</p>
                </div>
                {verdict && <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium"><RiskDot severity={verdict.severity} />{verdict.label}</span>}
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                {(["red", "yellow", "green"] as const).map((sev) => (
                  <div key={sev} className="rounded-md bg-surface py-2">
                    <dd className="text-xl font-semibold tabular-nums">{r ? counts[sev] : "–"}</dd>
                    <dt className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground"><RiskDot severity={sev} />{SEV_LABEL[sev]}</dt>
                  </div>
                ))}
              </dl>
              {isRunning && progress.total > 0 && (
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`Kontrollerar ${s.label}`} aria-valuenow={progress.done} aria-valuemax={progress.total}>
                  <div className="h-full bg-primary transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{isRunning ? `Kontrollerar… ${progress.done}/${progress.total || "?"}` : r ? `${r.pageCount} sidor · ${timeFmt.format(new Date(r.scannedAt))}` : queued ? "Väntar på tur" : "Inte kontrollerad än"}</span>
                <span className="flex gap-1.5">
                  {r && counts.red + counts.yellow > 0 && <Button size="sm" variant="ghost" onClick={() => fix(s.id, groups.filter((g) => g.severity !== "green"))}>Åtgärda alla</Button>}
                  <Button size="sm" variant="outline" disabled={!!running} onClick={() => void start([s.id])}>Kontrollera</Button>
                </span>
              </div>
            </section>
          );
        })}
      </div>

      {warnings.map((w) => <p key={w} className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">{w}</p>)}
      {acceptedQuery.isError && <p role="alert" className="text-sm text-destructive">Accepterade risker kunde inte läsas. Inga nya beslut kan sparas just nu.</p>}
      {!anyResult && !running && <p className="text-sm text-muted-foreground">Tryck på Kontrollera alla tre sajter. Det är de publicerade sidorna som granskas, så ändringar syns här först efter publicering.</p>}

      {anyResult && (
        <>
          <section aria-labelledby="risk-red" className="space-y-2">
            <h2 id="risk-red" className="flex items-center gap-2 text-lg font-semibold"><RiskDot severity="red" />Hög risk ({red.length})</h2>
            {red.length === 0
              ? <p className="flex items-center gap-2 rounded-md border border-border bg-card p-3 text-sm"><RiskDot severity="green" />Inga punkter med hög risk på de kontrollerade sajterna.</p>
              : renderList(red)}
          </section>
          <details className="group space-y-2">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-lg font-semibold"><RiskDot severity="yellow" />Bör granskas ({yellow.length})<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /></summary>
            {yellow.length === 0 ? <p className="text-sm text-muted-foreground">Inget att granska.</p> : renderList(yellow)}
          </details>
          <details className="group space-y-2">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-lg font-semibold"><RiskDot severity="green" />Låg risk ({green.length})<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /></summary>
            {green.length === 0 ? <p className="text-sm text-muted-foreground">Inga fynd.</p> : renderList(green)}
          </details>
          {acceptedGroups.length > 0 && <details className="space-y-2">
            <summary className="min-h-11 cursor-pointer text-sm font-medium">Accepterade risker ({acceptedGroups.length})</summary>
            <p className="text-xs text-muted-foreground">Dolda från översikten, inte åtgärdade på sajten. Du kan visa dem igen här.</p>
            {renderList(acceptedGroups, true)}
          </details>}
          {failed.length > 0 && (
            <details className="text-sm">
              <summary className="min-h-11 cursor-pointer font-semibold">Sidor som inte kunde läsas ({failed.length})</summary>
              <ul className="text-xs text-muted-foreground">{failed.map((p) => <li key={`${p.site.id}${p.path}`} className="break-all">{p.site.label}: {pageLabel(p.path)} – {p.reason}</li>)}</ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
