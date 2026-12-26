import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RestaurantPayrollPanel } from "@/components/personalloggen/RestaurantPayrollPanel";
import { useAppMode } from "@/lib/app-mode";
import { fetchProject } from "@/lib/queries";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { getSiteBrand } from "@/lib/site-brand";

export const Route = createFileRoute("/projects/$id/loneunderlag")({
  head: () => restaurantPageHead("Löneunderlag med OB", "Ta fram verksamhetens månadsunderlag, OB-timmar och lönefil."),
  component: PayrollPage,
});

function PayrollPage() {
  const { id } = Route.useParams();
  const mode = useAppMode();
  const { data: project, isLoading, error } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  if (!mode.ready) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  if (!mode.native || getSiteBrand() !== "personalloggen") return <Navigate to="/projects/$id/schema" params={{ id }} replace />;
  if (error) return <p className="text-sm text-muted-foreground">Kunde inte hämta verksamheten.</p>;
  if (isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  if (project.payroll_enabled === false) return <p className="text-sm text-muted-foreground">Löneunderlag är avstängt för verksamheten. Du kan slå på det under Inställningar → Funktioner.</p>;
  return <RestaurantPayrollPanel projectId={id} standalone />;
}