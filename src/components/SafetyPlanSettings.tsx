import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { projectSafetyPlanOverview, projectSetSafetyPlanRequired } from "@/lib/safety-plan.functions";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export function SafetyPlanSettings({ projectId }: { projectId: string }) {
  const [page, setPage] = useState(0);
  const load = useServerFn(projectSafetyPlanOverview);
  const save = useServerFn(projectSetSafetyPlanRequired);
  const qc = useQueryClient();
  const { data, isPending, error } = useQuery({ queryKey: ["safety-plan", projectId, page], queryFn: () => load({ data: { projectId, page } }), retry: false });
  const mutation = useMutation({ mutationFn: (required: boolean) => save({ data: { projectId, required } }), onSuccess: () => {
    void qc.invalidateQueries({ queryKey: ["safety-plan", projectId] });
    toast.success("Godkännandekravet har sparats");
  }, onError: (err: Error) => toast.error(err.message) });
  if (isPending) return <p className="mt-6 text-sm text-muted-foreground">Laddar godkännanden…</p>;
  if (error) return <p className="mt-6 text-sm text-muted-foreground">{error.message}</p>;
  if (!data) return null;
  return <section className="mt-8 border-t border-border pt-6">
    <h2 className="flex items-center gap-2 text-base font-semibold"><ShieldCheck className="h-5 w-5" /> Godkännande av arbetsmiljöplan</h2>
    <div className="mt-4 flex items-start justify-between gap-4">
      <div><Label htmlFor={`plan-required-${projectId}`}>Kräv godkännande före incheckning</Label>
        <p className="mt-1 text-sm text-muted-foreground">En gång per person och planversion. En ersatt plan måste godkännas på nytt.</p>
      </div>
      <Switch id={`plan-required-${projectId}`} checked={data.required} disabled={mutation.isPending || (!data.required && (!data.addonActive || !data.version))} onCheckedChange={(v) => mutation.mutate(v)} />
    </div>
    {!data.version && <p className="mt-2 text-sm text-warning">Ladda upp arbetsmiljöplanen innan du slår på kravet.</p>}
    {data.filename && <p className="mt-2 break-words text-xs text-muted-foreground">Aktuell plan: {data.filename}</p>}
    <h3 className="mt-6 text-sm font-semibold">Godkännanden ({data.count})</h3>
    {data.rows.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Ingen har godkänt planen ännu.</p> : <ul className="mt-2 divide-y divide-border">
      {data.rows.map((row) => <li key={row.id} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:justify-between sm:gap-4">
        <div className="min-w-0"><p className="break-words font-medium">{row.employee_name}</p><p className="break-words text-xs text-muted-foreground">{row.company_name}</p>
          <p className="break-words text-xs text-muted-foreground">{row.document_filename} · {row.document_version === data.version ? "Aktuell plan" : "Tidigare plan"}</p></div>
        <time className="shrink-0 text-xs text-muted-foreground" dateTime={row.accepted_at}>{new Date(row.accepted_at).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })}</time>
      </li>)}
    </ul>}
    {data.count > 25 && <div className="mt-3 flex items-center justify-end gap-2">
      <Button variant="outline" size="icon" aria-label="Föregående godkännanden" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
      <span className="text-xs">{page + 1} / {Math.ceil(data.count / 25)}</span>
      <Button variant="outline" size="icon" aria-label="Nästa godkännanden" disabled={(page + 1) * 25 >= data.count} onClick={() => setPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
    </div>}
  </section>;
}