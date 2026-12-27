import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckinMethodPicker } from "@/components/personalloggen/CheckinMethodPicker";
import { RestaurantCheckinCards } from "@/components/personalloggen/RestaurantCheckinCards";
import { useAppMode } from "@/lib/app-mode";
import { fetchProject } from "@/lib/queries";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { getSiteBrand } from "@/lib/site-brand";

export const Route = createFileRoute("/projects/$id/incheckning")({
  head: () => restaurantPageHead("Incheckning & QR-skylt", "Välj hur personalen checkar in och öppna QR-skylten eller stämpelklockan."),
  component: CheckinSettingsPage,
});

/** Appens egna hem för incheckningssätt, QR-skylt och stämpelklocka; webben har dem på Översikt. */
function CheckinSettingsPage() {
  const { id } = Route.useParams();
  const mode = useAppMode();
  const { data: project, isLoading, error } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  if (!mode.ready) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  if (!mode.native || getSiteBrand() !== "personalloggen") return <Navigate to="/projects/$id" params={{ id }} replace />;
  if (error) return <p className="text-sm text-muted-foreground">Kunde inte hämta verksamheten.</p>;
  if (isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  return (
    <div className="max-w-3xl space-y-6">
      <div className="restaurant-page-heading"><h2 className="text-lg font-semibold">Incheckning & QR-skylt</h2></div>
      <CheckinMethodPicker projectId={id} project={project} />
      <RestaurantCheckinCards projectId={id} project={project} checkinUrl={`${typeof window !== "undefined" ? window.location.origin : ""}/checkin/${project.qr_token}`} nativeApp showMethodPicker={false} />
    </div>
  );
}
