import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchProject } from "@/lib/queries";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { RestaurantFeaturePicker } from "@/components/personalloggen/RestaurantFeaturePicker";
import { RestaurantCheckinCards } from "@/components/personalloggen/RestaurantCheckinCards";
import { CheckinMethodPicker } from "@/components/personalloggen/CheckinMethodPicker";
import { useAppMode } from "@/lib/app-mode";

export const Route = createFileRoute("/projects/$id/funktioner")({
  head: () => restaurantPageHead("Funktioner", "Välj vilka funktioner verksamheten använder i Restaurangboken – schema, OB, telefonbok och platskontroll."),
  component: FeaturesPage,
});

function FeaturesPage() {
  const { id } = useParams({ from: "/projects/$id/funktioner" });
  const { native } = useAppMode();
  const { data: project, isLoading } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  if (isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  if ((project as { site_brand?: string }).site_brand !== "personalloggen") {
    return <p className="text-sm text-muted-foreground">Funktionsvalet finns i Restaurangboken.</p>;
  }
  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-3">
      <div className="restaurant-page-heading">
        <h2 className="text-lg font-semibold">Funktioner</h2>
        {native ? <details className="mt-1 text-sm text-muted-foreground"><summary className="cursor-pointer">Om funktionsvalen</summary><p className="mt-2">Anpassa Restaurangboken efter hur ni arbetar. Klicka på en ruta för att slå på eller av – valet gäller det här verksamhetsstället och kan ändras när som helst.</p></details> : <p className="mt-1 text-sm text-muted-foreground">Anpassa Restaurangboken efter hur ni arbetar. Klicka på en ruta för att slå på eller av – valet gäller det här verksamhetsstället och kan ändras när som helst.</p>}
      </div>
      <RestaurantFeaturePicker projectId={id} project={project as never} showAlways={!native} />
      </div>
      {native ? (
        <div id="incheckning" className="scroll-mt-28 space-y-6">
          <CheckinMethodPicker projectId={id} project={project} />
          <RestaurantCheckinCards projectId={id} project={project} checkinUrl={`${typeof window !== "undefined" ? window.location.origin : ""}/checkin/${project.qr_token}`} nativeApp showMethodPicker={false} />
        </div>
      ) : <p className="text-sm text-muted-foreground">Om personalen checkar in i egen mobil, på gemensam surfplatta eller båda väljer du på Översikt.</p>}
    </div>
  );
}
