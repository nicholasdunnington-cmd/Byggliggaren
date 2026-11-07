import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchProject } from "@/lib/queries";
import { ProjectSubscriptionPanel } from "@/components/ProjectSubscriptionPanel";

export const Route = createFileRoute("/projects/$id/abonnemang")({
  head: () => ({ meta: [
    { title: "Abonnemang – Byggliggaren" },
    { name: "description", content: "Hantera prenumeration, förnyelse och avaktivering för projektet." },
    { property: "og:title", content: "Abonnemang – Byggliggaren" },
    { property: "og:description", content: "Hantera prenumeration, förnyelse och avaktivering för projektet." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: Subscription,
});

function Subscription() {
  const { id } = useParams({ from: "/projects/$id/abonnemang" });
  const { data: project, isLoading } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  if (isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  const p = project as any;
  return (
    <div className="max-w-md space-y-2">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Abonnemang</h2>
      <p className="text-sm">Status: <span className="font-medium">{p.active ? "Aktivt" : "Inaktivt"}</span></p>
      {!p.active && <p className="text-sm text-muted-foreground">Projektet aktiveras från översikten.</p>}
      <ProjectSubscriptionPanel projectId={id} project={p} />
    </div>
  );
}
