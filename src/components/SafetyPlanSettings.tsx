import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { projectSafetyPlanOverview, projectSetSafetyPlanRequired, projectSafetyPlanReport } from "@/lib/safety-plan.functions";
import { buildSafetyPlanReportPdf } from "@/lib/safety-plan-report-pdf";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ChevronRight, ChevronDown, ShieldCheck, FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function SafetyPlanSettings({ projectId, children }: { projectId: string; children?: ReactNode }) {
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const load = useServerFn(projectSafetyPlanOverview);
  const save = useServerFn(projectSetSafetyPlanRequired);
  const report = useServerFn(projectSafetyPlanReport);
  const [pdf, setPdf] = useState<{ url: string; name: string } | null>(null);
  const [preparing, setPreparing] = useState(false);
  const qc = useQueryClient();
  const { data, isPending, error } = useQuery({ queryKey: ["safety-plan", projectId, page], queryFn: () => load({ data: { projectId, page } }), retry: false });
  useEffect(() => { setPdf(null); }, [data?.version]);
  useEffect(() => () => { if (pdf) URL.revokeObjectURL(pdf.url); }, [pdf]);
  async function prepare() {
    setPreparing(true);
    try {
      const r = await report({ data: { projectId } });
      const blob = await buildSafetyPlanReportPdf(r);
      setPdf({ url: URL.createObjectURL(blob), name: `arbetsmiljoplan-godkannanden-${new Date().toISOString().slice(0, 10)}.pdf` });
    } catch (err) { toast.error(err instanceof Error ? err.message : "Kunde inte skapa rapporten"); }
    finally { setPreparing(false); }
  }
  const mutation = useMutation({ mutationFn: (required: boolean) => save({ data: { projectId, required } }), onSuccess: () => {
    void qc.invalidateQueries({ queryKey: ["safety-plan", projectId] });
    toast.success("Godkännandekravet har sparats");
  }, onError: (err: Error) => toast.error(err.message) });
  return <section className="mt-6 rounded-lg border border-border bg-card p-4 sm:p-5" aria-label="Arbetsmiljöplan">
    <div className="flex items-center gap-2.5">
      <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
      <h2 className="text-base font-semibold">Arbetsmiljöplan</h2>
    </div>
    {children}
    {isPending ? <p className="mt-4 text-sm text-muted-foreground">Laddar godkännanden…</p>
      : error ? <p className="mt-4 text-sm text-muted-foreground">{error.message}</p>
      : data && <>
      <div className="mt-4 flex items-start justify-between gap-4 border-t border-border pt-4">
        <div className="min-w-0"><Label htmlFor={`plan-required-${projectId}`}>Kräv godkännande före incheckning</Label>
          <p className="mt-1 text-xs text-muted-foreground">En gång per person och planversion. Ny plan kräver nytt godkännande.</p>
        </div>
        <Switch className="shrink-0" id={`plan-required-${projectId}`} checked={data.required} disabled={mutation.isPending || (!data.required && (!data.addonActive || !data.version))} onCheckedChange={(v) => mutation.mutate(v)} />
      </div>
      {!data.version && <p className="mt-2 text-xs text-muted-foreground">Ladda upp planen för att slå på kravet.</p>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div>
          <h3 className="text-sm font-medium">Godkännanden <span className="text-muted-foreground">· {data.count}</span></h3>
          <p className="mt-0.5 text-xs text-muted-foreground">Sparade med företag, tidpunkt och planversion.</p>
        </div>
        {pdf ? <Button asChild variant="outline" size="sm" className="h-10 gap-1.5"><a href={pdf.url} download={pdf.name}><FileDown className="h-4 w-4" /> Ladda ner PDF</a></Button>
          : <Button variant="outline" size="sm" className="h-10 gap-1.5" onClick={prepare} disabled={preparing}>{preparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Godkännanderapport</Button>}
      </div>
      {data.rows.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Ingen har godkänt planen ännu.</p> : <ul className="mt-3 divide-y divide-border">
        {(expanded ? data.rows : data.rows.slice(0, 3)).map((row) => <li key={row.id} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:justify-between sm:gap-4">
          <div className="min-w-0"><p className="break-words font-medium">{row.employee_name}</p><p className="break-words text-xs text-muted-foreground">{row.company_name}</p>
            <p className="break-words text-xs text-muted-foreground">{row.document_filename} · {row.document_version === data.version ? "Aktuell plan" : "Tidigare plan"}</p></div>
          <time className="shrink-0 text-xs text-muted-foreground" dateTime={row.accepted_at}>{new Date(row.accepted_at).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })}</time>
        </li>)}
      </ul>}
      {data.count > 3 && <Button variant="ghost" size="sm" className="mt-1 gap-1.5" aria-expanded={expanded} onClick={() => { setExpanded(!expanded); setPage(0); }}><ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />{expanded ? "Visa färre" : "Visa alla godkännanden"}</Button>}
      {expanded && data.count > 25 && <div className="mt-3 flex items-center justify-end gap-2">
        <Button variant="outline" size="icon" aria-label="Föregående godkännanden" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
        <span className="text-xs">{page + 1} / {Math.ceil(data.count / 25)}</span>
        <Button variant="outline" size="icon" aria-label="Nästa godkännanden" disabled={(page + 1) * 25 >= data.count} onClick={() => setPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
      </div>}
    </>}
  </section>;
}
