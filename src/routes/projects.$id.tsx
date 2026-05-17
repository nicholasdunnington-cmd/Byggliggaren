import { createFileRoute, Outlet, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { ProjectTabs } from "@/components/ProjectTabs";
import { fetchProject } from "@/lib/queries";

export const Route = createFileRoute("/projects/$id")({
  component: ProjectLayout,
});

function ProjectLayout() {
  const { id } = useParams({ from: "/projects/$id" });
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });

  return (
    <AppShell>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">{project?.name ?? "…"}</h1>
        {project?.address && <p className="text-sm text-muted-foreground mt-0.5">{project.address}</p>}
      </div>
      <ProjectTabs id={id} />
      <Outlet />
    </AppShell>
  );
}
