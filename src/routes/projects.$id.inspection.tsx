import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchProject, fetchCheckIns } from "@/lib/queries";
import { computeLivePresence, formatTime, formatDateTime } from "@/lib/presence";
import { Button } from "@/components/ui/button";
import { Download, Eye } from "lucide-react";
import { exportCsv, exportPdf } from "@/lib/export";

export const Route = createFileRoute("/projects/$id/inspection")({
  component: Inspection,
});

function Inspection() {
  const { id } = useParams({ from: "/projects/$id/inspection" });
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const { data: checkIns } = useQuery({ queryKey: ["checkins", id], queryFn: () => fetchCheckIns(id) });

  const onSite = computeLivePresence(checkIns ?? []);
  const recent = (checkIns ?? []).slice(0, 50);

  return (
    <div className="space-y-6">
      <div className="border-l-4 border-primary bg-surface px-4 py-3 flex items-center gap-2 text-sm">
        <Eye className="h-4 w-4 text-primary" />
        <span className="font-medium">Inspektionsläge</span>
        <span className="text-muted-foreground">— endast visning</span>
      </div>

      {project && (
        <section className="border border-border rounded-md bg-card p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">Projekt</h3>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <Info label="Projektnamn" value={project.name} />
            <Info label="Adress" value={project.address} />
            <Info label="Byggherre" value={project.byggherre} />
            <Info label="Huvudentreprenör" value={project.huvudentreprenor} />
            <Info label="Org.nummer" value={project.org_nr} />
            <Info label="SKV ID" value={project.skv_id} />
          </div>
        </section>
      )}

      <section>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-3">På plats nu ({onSite.length})</h3>
        {onSite.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ingen incheckad.</p>
        ) : (
          <ul className="border border-border rounded-md bg-card divide-y divide-border">
            {onSite.map((p) => (
              <li key={p.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                <span><span className="font-medium">{p.name}</span> <span className="text-muted-foreground">· {p.company}</span></span>
                <span className="font-mono text-xs">IN {formatTime(p.inTime)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Senaste händelser</h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => exportCsv(checkIns ?? [])}><Download className="h-4 w-4 mr-1.5" />CSV</Button>
            <Button variant="outline" size="sm" onClick={() => exportPdf(checkIns ?? [])}><Download className="h-4 w-4 mr-1.5" />PDF</Button>
          </div>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga händelser.</p>
        ) : (
          <div className="border border-border rounded-md bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
                <tr><th className="px-4 py-2.5">Tid</th><th className="px-4 py-2.5">Namn</th><th className="px-4 py-2.5">Företag</th><th className="px-4 py-2.5">Typ</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recent.map((r: any) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2 font-mono text-xs">{formatDateTime(r.ts)}</td>
                    <td className="px-4 py-2">{r.employees?.name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{r.employees?.companies?.name}</td>
                    <td className="px-4 py-2">{r.type === "in" ? "IN" : "UT"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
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
