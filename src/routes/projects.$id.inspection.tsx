import { createFileRoute, useParams } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { fetchProject, fetchCheckIns, fetchCheckInAudits } from "@/lib/queries";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { computeLivePresence, formatTime, formatDateTime } from "@/lib/presence";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Download, Eye, FileCode2, Share2, Copy, Loader2 } from "lucide-react";
import { exportCsv, exportPdf, type InspectionRow } from "@/lib/export";
import { buildSkvXml, downloadXml, skvFilename, skvTime, type SkvExportMode } from "@/lib/skv-xml";
import { createSkvShare } from "@/utils/skv.functions";
import { toast } from "sonner";
import { ControlVisitPanel } from "@/components/ControlVisitPanel";
import skatteverketLogo from "@/assets/skatteverket-logo.jpg.asset.json";

export const Route = createFileRoute("/projects/$id/inspection")({
  head: () => {
    const brand = getSiteBrand() === "personalloggen" ? "Restaurangboken" : getSiteBrand() === "pizza" ? "Pizzaregistret" : "Byggliggaren";
    const title = `Personalliggare vid kontroll – ${brand}`; const description = "Projektets personalliggare med historik, tillägg och spårbara rättelser för kontroll.";
    return {meta:[{title},{name:"description",content:description},{property:"og:title",content:title},{property:"og:description",content:description},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex"}]};
  },
  component: Inspection,
});

function Inspection() {
  const { id } = useParams({ from: "/projects/$id/inspection" });
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const { data: checkIns, isPending: entriesPending, error: entriesError } = useQuery({ queryKey: ["checkins", id], queryFn: () => fetchCheckIns(id) });
  const { data: audits, isPending: auditsPending, error: auditsError } = useQuery({ queryKey: ["checkin-audits-project", id], queryFn: () => fetchCheckInAudits(id) });
  const incomplete = entriesPending || auditsPending || !!entriesError || !!auditsError;
  const createShare = useServerFn(createSkvShare);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [share, setShare] = useState<{ url: string; password: string; expiresAt: string } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [mode, setMode] = useState<SkvExportMode>("total");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const onSite = computeLivePresence(checkIns ?? []);
  const [historyPage, setHistoryPage] = useState(0);
  const allRows: InspectionRow[] = checkIns ?? [];
  const pageCount = Math.max(1, Math.ceil(allRows.length / 50));
  const currentPage = Math.min(historyPage, pageCount - 1);
  const recent = allRows.slice(currentPage * 50, (currentPage + 1) * 50);
  const rowById = new Map(allRows.map(row => [row.id, row]));
  const identities = new Map(allRows.map(row => [row.employee_id, row.employees]));
  const exportContext = { project, audits: audits ?? [] };

  function buildXml() {
    return buildSkvXml(project as any, (checkIns ?? []) as any, {
      mode,
      ...(mode === "period"
        ? {
            from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
            to: to ? new Date(`${to}T23:59:59`).toISOString() : undefined,
          }
        : {}),
      audits: (audits ?? []) as any,
    });
  }

  function onExportXml() {
    if (!project || incomplete) return;
    if (mode === "period" && (!from || !to)) {
      toast.error("Ange både från- och till-datum.");
      return;
    }
    downloadXml(skvFilename(project as any), buildXml());
    setExportOpen(false);
  }

  async function onShare() {
    if (!project || shareLoading) return;
    if (mode === "period" && (!from || !to)) {
      toast.error("Ange både från- och till-datum.");
      return;
    }
    setShareLoading(true);
    try {
      const res = await createShare({
        data: {
          projectId: id,
          mode,
          ...(mode === "period"
            ? {
                from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
                to: to ? new Date(`${to}T23:59:59`).toISOString() : undefined,
              }
            : {}),
        },
      });
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setShare({
        url: `${origin}/skv/${res.id}`,
        password: res.password,
        expiresAt: res.expiresAt,
      });
      setShareOpen(true);
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte skapa delningslänk");
    } finally {
      setShareLoading(false);
    }
  }


  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} kopierad`);
    } catch {
      toast.error("Kunde inte kopiera");
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-l-4 border-primary bg-surface px-4 py-3 flex items-center gap-2 text-sm">
        <Eye className="h-4 w-4 text-primary" />
        <span className="font-medium">Inspektionsläge</span>
        <span className="text-muted-foreground">— endast visning</span>
      </div>

      {project && (
        <section className="border border-border rounded-md bg-card p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">{getSiteBrand() === "byggliggaren" ? "Projekt" : "Verksamhet"}</h3>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <Info label={getSiteBrand() === "pizza" ? "Pizzerians namn" : getSiteBrand() === "personalloggen" ? "Verksamhetens namn" : "Projektnamn"} value={project.name} />
            <Info label="Adress" value={project.address} />
            {getSiteBrand() === "byggliggaren" && <Info label="Byggherre" value={project.byggherre} />}
            <Info label={getSiteBrand() === "byggliggaren" ? "Huvudentreprenör" : "Företagsnamn"} value={project.huvudentreprenor} />
            <Info label="Org.nummer" value={project.org_nr} />
            {getSiteBrand() === "byggliggaren" && <Info label="SKV ID" value={project.skv_id} />}
          </div>
        </section>
      )}

      <section className="border border-border rounded-md bg-card p-5">
        <div className="flex items-center justify-between gap-4 mb-1">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Skatteverket
          </h3>
          <img
            src={skatteverketLogo.url}
            alt="Skatteverket"
            className="h-6 w-auto opacity-80"
            loading="lazy"
          />
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Exportera personalliggaren enligt Skatteverkets XML-schema (v1.1) för
          {getSiteBrand() === "byggliggaren" ? "byggverksamhet" : "verksamheten"} — totaluttag, valfri period eller en ögonblicksbild av
          dem som är verksamma just nu. Du kan också dela en tillfällig länk som
          skyddas av ett kort lösenord du ger muntligen.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={incomplete} onClick={() => setExportOpen(true)} variant="outline">
            <FileCode2 className="h-4 w-4 mr-1.5" />
            Exportera XML (SKV)
          </Button>
          <CtaPill
            onClick={onShare}
            disabled={shareLoading}
            size="sm"
            leftIcon={shareLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
          >
            Dela med Skatteverket
          </CtaPill>
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Filnamn enligt Skatteverkets format:{" "}
          <span className="font-mono">{project ? skvFilename(project as any) : "..."}</span>
        </p>
      </section>
      {project && getSiteBrand() === "byggliggaren" && project.site_brand === "byggliggaren" && <ControlVisitPanel projectId={id} phone={project.control_contact_phone} />}
      {incomplete && <p role="status" className="text-sm text-muted-foreground">{entriesError || auditsError ? "Kunde inte hämta komplett historik. Export är spärrad." : "Hämtar komplett stämplings- och rättelsehistorik…"}</p>}
      <details className="border-t border-border pt-3"><summary className="cursor-pointer text-sm font-medium">Rättelser och tillägg ({audits?.length ?? 0})</summary><div className="space-y-3 mt-3">{(audits ?? []).map(a => { const person = rowById.get(a.check_in_id)?.employees; return <div key={a.id} className="text-xs border-l-2 border-border pl-3"><p className="font-medium">{person?.name} · {person?.personal_number} · {person?.companies?.name} · {person?.companies?.org_nr}</p><p>{skvTime(a.created_at).replace("T", " ")} · {a.editor_name ?? a.edited_by} · {a.editor_identity}</p><p>{a.old_ts ? `${skvTime(a.old_ts).replace("T", " ")} (${a.old_type}) → ` : "Efterhandsregistrering: "}{skvTime(a.new_ts).replace("T", " ")} ({a.new_type})</p><p>{a.reason}</p><p className="text-muted-foreground break-all">Stämplings-ID: {a.check_in_id} · Rättelse-ID: {a.id}</p></div>; })}</div></details>

      <Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Exportera SKV-XML</DialogTitle>
            <DialogDescription>
              Välj vad filen ska innehålla. Rättelser av stämplingar följer med
              som rättelseaktiviteter enligt schemat.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              {(
                [
                  ["total", "Totaluttag", "Hela personalliggaren"],
                  ["period", "Period", "Välj från- och till-datum"],
                  ["snapshot", "Ögonblicksbild", "De som är verksamma just nu"],
                ] as const
              ).map(([value, label, hint]) => (
                <label key={value} className="flex items-start gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="skv-mode"
                    className="mt-1"
                    checked={mode === value}
                    onChange={() => setMode(value)}
                  />
                  <span>
                    <span className="font-medium">{label}</span>
                    <span className="block text-xs text-muted-foreground">{hint}</span>
                  </span>
                </label>
              ))}
            </div>

            {mode === "period" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="skv-from">Från</Label>
                  <Input id="skv-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="skv-to">Till</Label>
                  <Input id="skv-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setExportOpen(false)}>Avbryt</Button>
            <Button onClick={onExportXml}>
              <FileCode2 className="h-4 w-4 mr-1.5" />
              Ladda ner XML
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      <section>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">På plats nu ({onSite.length})</h3>
        {onSite.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ingen incheckad.</p>
        ) : (
          <ul className="border border-border rounded-md bg-card divide-y divide-border">
            {onSite.map((p) => (
              <li key={p.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span className="min-w-0"><span className="font-medium">{p.name}</span><span className="block text-xs text-muted-foreground break-words">{identities.get(p.id)?.personal_number}</span><span className="block text-xs text-muted-foreground break-words">{p.company} · {identities.get(p.id)?.companies?.org_nr}</span></span>
                <span className="font-mono text-xs">IN {formatTime(p.inTime)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="flex flex-wrap gap-3 items-center justify-between mb-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Stämplingshistorik ({allRows.length}) <span className="normal-case font-normal">(svensk tid)</span></h3>
          <div className="flex gap-2">
            <Button disabled={incomplete || !project} variant="outline" size="sm" onClick={() => exportCsv(allRows, exportContext)}><Download className="h-4 w-4 mr-1.5" />CSV</Button>
            <Button disabled={incomplete || !project} variant="outline" size="sm" onClick={() => exportPdf(allRows, exportContext)}><Download className="h-4 w-4 mr-1.5" />PDF</Button>
          </div>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga händelser.</p>
        ) : (
          <div className="border border-border rounded-md bg-card overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
                <tr><th className="px-4 py-2.5">Tid (svensk tid)</th><th className="px-4 py-2.5">Namn / personidentifiering</th><th className="px-4 py-2.5">Företag / organisationsnummer</th><th className="px-4 py-2.5">Typ</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recent.map((r: any) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2 font-mono text-xs">{skvTime(r.ts).replace("T", " ")}</td>
                    <td className="px-4 py-2">{r.employees?.name}<span className="block text-xs text-muted-foreground">{r.employees?.personal_number}</span></td>
                    <td className="px-4 py-2 text-muted-foreground">{r.employees?.companies?.name}<span className="block text-xs">{r.employees?.companies?.org_nr}</span></td>
                    <td className="px-4 py-2">{r.type === "in" ? "IN" : "UT"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pageCount > 1 && <div className="mt-3 flex items-center justify-between gap-2"><Button variant="outline" size="sm" disabled={currentPage === 0} onClick={() => setHistoryPage(currentPage - 1)}>Föregående</Button><span className="text-xs text-muted-foreground">Sida {currentPage + 1} av {pageCount}</span><Button variant="outline" size="sm" disabled={currentPage === pageCount - 1} onClick={() => setHistoryPage(currentPage + 1)}>Nästa</Button></div>}
      </section>

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delningslänk till Skatteverket</DialogTitle>
            <DialogDescription>
              Skicka länken till Skatteverket och meddela lösenordet muntligen.
              Länken är giltig i 14 dagar.
            </DialogDescription>
          </DialogHeader>
          {share && (
            <div className="space-y-3">
              <div>
                <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Länk</div>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={share.url}
                    className="flex-1 min-w-0 px-3 py-2 text-sm border border-border rounded-md bg-surface font-mono"
                    onFocus={(e) => e.currentTarget.select()}
                  />
                  <Button variant="outline" size="icon" onClick={() => copyText(share.url, "Länk")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Lösenord (säg muntligen)</div>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={share.password}
                    className="flex-1 min-w-0 px-3 py-2 text-lg border border-border rounded-md bg-surface font-mono tracking-[0.3em] text-center"
                    onFocus={(e) => e.currentTarget.select()}
                  />
                  <Button variant="outline" size="icon" onClick={() => copyText(share.password, "Lösenord")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Går ut {new Date(share.expiresAt).toLocaleDateString("sv-SE")}.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShareOpen(false)}>Stäng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <div className="text-xs uppercase text-muted-foreground">{label}</div>
      <div className="font-medium">{value || "—"}</div>
    </div>
  );
}
