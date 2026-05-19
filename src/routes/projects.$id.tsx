import { createFileRoute, Outlet, useParams, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ProjectTabs } from "@/components/ProjectTabs";
import { fetchProject } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/projects/$id")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: ProjectLayout,
});

function ProjectLayout() {
  const { id } = useParams({ from: "/projects/$id" });
  const qc = useQueryClient();
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const [activating, setActivating] = useState(false);

  async function activate() {
    setActivating(true);
    const { error } = await supabase.from("projects").update({ active: true }).eq("id", id);
    setActivating(false);
    if (error) {
      toast.error("Kunde inte aktivera projektet");
      return;
    }
    toast.success("Projektet är aktiverat");
    qc.invalidateQueries({ queryKey: ["project", id] });
  }

  return (
    <AppShell>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold">{project?.name ?? "…"}</h1>
            {project && (
              project.active ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-success/10 text-success">
                  <CheckCircle2 className="h-3 w-3" /> Aktiv
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
                  <AlertCircle className="h-3 w-3" /> Inaktiv
                </span>
              )
            )}
          </div>
          {project?.address && <p className="text-sm text-muted-foreground mt-0.5">{project.address}</p>}
        </div>
      </div>

      {project && !project.active && (
        <div className="mb-6 border border-border bg-surface rounded-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="font-medium">Aktivera projektet</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Incheckning via QR är pausad tills projektet är aktivt.
            </p>
          </div>
          <Button onClick={activate} disabled={activating}>
            {activating ? "Aktiverar…" : "Aktivera projekt"}
          </Button>
        </div>
      )}

      <ProjectTabs id={id} />
      <Outlet />
    </AppShell>
  );
}
