import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminListProjects, adminSetProjectActive } from "@/lib/admin.functions";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/")({
  component: AdminProjects,
});

function fmtDate(s: string | null) {
  if (!s) return "–";
  return new Date(s).toLocaleDateString("sv-SE");
}

function daysBetween(a: string | null, b: string | null) {
  if (!a || !b) return null;
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

function AdminProjects() {
  const fn = useServerFn(adminListProjects);
  const setActiveFn = useServerFn(adminSetProjectActive);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "projects"], queryFn: () => fn() });

  const mutation = useMutation({
    mutationFn: (vars: { projectId: string; active: boolean; freeMonth?: boolean }) =>
      setActiveFn({ data: vars }),
    onSuccess: (_d, vars) => {
      toast.success(vars.active ? "Projekt aktiverat" : "Projekt inaktiverat");
      qc.invalidateQueries({ queryKey: ["admin", "projects"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const total = data?.length ?? 0;
  const active = data?.filter((p) => p.active).length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Projekt</h1>
        <p className="text-sm text-muted-foreground mt-1">Alla registrerade projekt med ägare och förväntad löptid.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Stat label="Totalt" value={total} />
        <Stat label="Aktiva" value={active} />
        <Stat label="Inaktiva" value={total - active} />
      </div>

      <div className="border border-border rounded-md bg-card overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Laddar…</p>
        ) : !data || data.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Inga projekt än.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2.5">Projekt</th>
                  <th className="text-left px-4 py-2.5">Ägare</th>
                  <th className="text-left px-4 py-2.5">Status</th>
                  <th className="text-left px-4 py-2.5">Start</th>
                  <th className="text-left px-4 py-2.5">Slut</th>
                  <th className="text-left px-4 py-2.5">Löptid</th>
                  <th className="text-left px-4 py-2.5">Skapad</th>
                  <th className="text-right px-4 py-2.5">Åtgärder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.map((p) => {
                  const dur = daysBetween(p.start_date, p.end_date);
                  const busy = mutation.isPending && mutation.variables?.projectId === p.id;
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{p.name}</div>
                        {p.address && <div className="text-xs text-muted-foreground">{p.address}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{p.owner?.email ?? "–"}</td>
                      <td className="px-4 py-2.5">
                        {p.active ? (
                          <span className="inline-flex items-center gap-1 text-success text-xs font-medium"><CheckCircle2 className="h-3 w-3" />Aktiv</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-muted-foreground text-xs"><AlertCircle className="h-3 w-3" />Inaktiv</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">{fmtDate(p.start_date)}</td>
                      <td className="px-4 py-2.5">{fmtDate(p.end_date)}</td>
                      <td className="px-4 py-2.5">{dur != null ? `${dur} dgr` : "–"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{fmtDate(p.created_at)}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-2">
                          {p.active ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => {
                                if (confirm(`Inaktivera ${p.name}?`))
                                  mutation.mutate({ projectId: p.id, active: false });
                              }}
                            >
                              Inaktivera
                            </Button>
                          ) : (
                            <CtaPill
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                if (confirm(`Aktivera ${p.name} kostnadsfritt i en månad?`))
                                  mutation.mutate({ projectId: p.id, active: true, freeMonth: true });
                              }}
                            >
                              Aktivera 1 mån gratis
                            </CtaPill>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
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
