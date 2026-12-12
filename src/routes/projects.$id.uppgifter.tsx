import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { fetchProject } from "@/lib/queries";
import { getSiteBrand } from "@/lib/site-brand";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { ProjectDetailsCard } from "@/components/ProjectDetailsCard";
import type { ProjectWithLocation } from "@/lib/location.types";

export const Route = createFileRoute("/projects/$id/uppgifter")({
  head: () => getSiteBrand() === "personalloggen"
    ? restaurantPageHead("Verksamhetsuppgifter", "Namn, adress och organisationsnummer som visas i personalliggaren vid ett kontrollbesök.")
    : { meta: [{ title: "Projektuppgifter – Byggliggaren" }, { name: "description", content: "Projektets namn, adress och företagsuppgifter." }, { property: "og:title", content: "Projektuppgifter – Byggliggaren" }, { property: "og:description", content: "Projektets namn, adress och företagsuppgifter." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] },
  component: DetailsPage,
});

function DetailsPage() {
  const { id } = useParams({ from: "/projects/$id/uppgifter" });
  const { data, isLoading } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const [open, setOpen] = useState(false);
  const project = data as unknown as ProjectWithLocation | undefined;
  if (isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  // Restaurangboken har kostnad och abonnemang på en egen sida under Inställningar.
  const restaurant = (data as { site_brand?: string } | undefined)?.site_brand === "personalloggen";
  return (
    <div className="max-w-xl">
      <ProjectDetailsCard id={id} project={project} open={open} onOpenChange={setOpen} billing={!restaurant} className="rounded-md border border-border bg-card p-4 sm:p-6" />
    </div>
  );
}
