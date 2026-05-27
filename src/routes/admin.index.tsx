import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminListProjects, adminSetProjectActive } from "@/lib/admin.functions";
import { CheckCircle2, AlertCircle, ChevronRight, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { useState } from "react";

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

type Project = {
  id: string;
  name: string;
  address: string;
  owner_id: string | null;
  active: boolean;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  stripe_subscription_id: string | null;
  owner: { email: string | null; full_name: string | null } | null;
};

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

  // Group by owner
  const grouped = (data ?? []).reduce<Record<string, Project[]>>((acc, p) => {
    const key = p.owner_id ?? "__none__";
    if (!acc[key]) acc[key] = [];
    acc[key].push(p as Project);
    return acc;
  }, {});

  const ownerKeys = Object.keys(grouped).sort((a, b) => {
    const aName = (grouped[a][0].owner?.email ?? "").toLowerCase();
    const bName = (grouped[b][0].owner?.email ?? "").toLowerCase();
    return aName.localeCompare(bName);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Projekt</h1>
        <p className="text-sm text-muted-foreground mt-1">Alla registrerade projekt grupperade per ägare.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Stat label="Totalt" value={total} />
        <Stat label="Aktiva" value={active} />
        <Stat label="Användare" value={ownerKeys.length} />
      </div>

      <div className="space-y-2">
        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground border border-border rounded-md bg-card">Laddar…</p>
        ) : !data || data.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground border border-border rounded-md bg-card">Inga projekt än.</p>
        ) : (
          ownerKeys.map((key) => {
            const projects = grouped[key];
            const owner = projects[0].owner;
            return (
              <UserGroup
                key={key}
                owner={owner}
                projects={projects}
                mutation={mutation}
              />
            );
          })
        )}
      </div>
    </div>
  );
}

function UserGroup({
  owner,
  projects,
  mutation,
}: {
  owner: { email: string | null; full_name: string | null } | null;
  projects: Project[];
  mutation: ReturnType<typeof useMutation<any, Error, any>>;
}) {
  const [open, setOpen] = useState(false);
  const activeCount = projects.filter((p) => p.active).length;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="border border-border rounded-md bg-card overflow-hidden">
      <CollapsibleTrigger asChild>
        <button className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-surface transition-colors cursor-pointer">
          <ChevronRight className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <User className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <div className="font-medium truncate">{owner?.email ?? "Okänd ägare"}</div>
              {owner?.full_name && <div className="text-xs text-muted-foreground truncate">{owner.full_name}</div>}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-3 shrink-0">
            <span className="text-xs text-muted-foreground">{projects.length} projekt</span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
              <CheckCircle2 className="h-3 w-3" />
              {activeCount} aktiva
            </span>
          </div>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2">Projekt</th>
                <th className="text-left px-4 py-2">Status</th>
                <th className="text-left px-4 py-2">Start</th>
                <th className="text-left px-4 py-2">Slut</th>
                <th className="text-left px-4 py-2">Löptid</th>
                <th className="text-left px-4 py-2">Skapad</th>
                <th className="text-right px-4 py-2">Åtgärder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {projects.map((p) => {
                const dur = daysBetween(p.start_date, p.end_date);
                const busy = mutation.isPending && mutation.variables?.projectId === p.id;
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-2">
                      <div className="font-medium">{p.name}</div>
                      {p.address && <div className="text-xs text-muted-foreground">{p.address}</div>}
                    </td>
                    <td className="px-4 py-2">
                      {p.active ? (
                        <span className="inline-flex items-center gap-1 text-success text-xs font-medium"><CheckCircle2 className="h-3 w-3" />Aktiv</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-muted-foreground text-xs"><AlertCircle className="h-3 w-3" />Inaktiv</span>
                      )}
                    </td>
                    <td className="px-4 py-2">{fmtDate(p.start_date)}</td>
                    <td className="px-4 py-2">{fmtDate(p.end_date)}</td>
                    <td className="px-4 py-2">{dur != null ? `${dur} dgr` : "–"}</td>
                    <td className="px-4 py-2 text-muted-foreground">{fmtDate(p.created_at)}</td>
                    <td className="px-4 py-2">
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
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => {
                              if (confirm(`Aktivera ${p.name} kostnadsfritt i en månad?`))
                                mutation.mutate({ projectId: p.id, active: true, freeMonth: true });
                            }}
                          >
                            Aktivera 1 mån gratis
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CollapsibleContent>
    </Collapsible>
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
