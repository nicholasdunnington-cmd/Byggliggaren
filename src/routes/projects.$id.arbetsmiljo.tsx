import { createFileRoute } from "@tanstack/react-router";
import { ConstructionSectionMenu } from "@/components/ConstructionProjectMenu";

export const Route = createFileRoute("/projects/$id/arbetsmiljo")({
  head: () => ({ meta: [
    { title: "Arbetsmiljö & dagbok – Byggliggaren" },
    { name: "description", content: "Välj arbetsmiljö och dokument, entreprenaddagbok eller skyddsrond för projektet." },
    { property: "og:title", content: "Arbetsmiljö & dagbok – Byggliggaren" },
    { property: "og:description", content: "Projektets arbetsmiljö, dokument, entreprenaddagbok och skyddsrond." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: WorkMenu,
});

function WorkMenu() {
  const { id } = Route.useParams();
  return <ConstructionSectionMenu id={id} section="work" />;
}