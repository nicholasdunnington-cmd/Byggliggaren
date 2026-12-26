import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Rocket } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { restaurantAppGuide, restaurantVenueStatus } from "@/lib/restaurant-features";
import { projectCheckinMethod } from "@/lib/checkin-method";
import { onCheckinReady, readCheckinReady } from "@/lib/restaurant-guide-flags";
import { RestaurantQuickStart } from "@/components/personalloggen/RestaurantQuickStart";

type Venue = { id: string; name: string; active?: boolean | null };
type CardProject = { name?: string | null; address?: string | null; active?: boolean | null; restaurant_trial_end?: string | null; stripe_subscription_id?: string | null };

/** Appens översikt: mörkt kort som visar vilken verksamhet man är i, dess status och byte när det finns flera. */
export function RestaurantVenueCard({ id, project, venues }: { id: string; project: CardProject; venues: Venue[] }) {
  const navigate = useNavigate();
  const status = restaurantVenueStatus(project);
  const trialDate = project.restaurant_trial_end ? new Date(project.restaurant_trial_end).toLocaleDateString("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" }).replace(/\.$/, "") : null;
  const label = status === "trial" ? `Provmånad${trialDate ? ` till ${trialDate}` : ""}` : status === "active" ? "Aktiv" : status === "paused" ? "Pausad" : "Inte aktiverad";
  const canSwitch = venues.length > 1;
  return (
    <section aria-label="Aktuell verksamhet" className="restaurant-venue-card rounded-2xl p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide opacity-70">Aktuell verksamhet</p>
          <h1 className="mt-1 truncate text-xl font-semibold">{project.name ?? "…"}</h1>
          {project.address && <p className="mt-0.5 truncate text-sm opacity-75">{project.address}</p>}
        </div>
        {canSwitch && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="restaurant-venue-switch inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-medium" aria-label="Byt verksamhet">
              Byt <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 max-w-[calc(100vw-32px)]">
              {venues.map((v) => (
                <DropdownMenuItem key={v.id} disabled={v.id === id} onSelect={() => navigate({ to: "/projects/$id", params: { id: v.id } })} className="gap-2">
                  <span className={"h-1.5 w-1.5 shrink-0 rounded-full " + (v.active ? "bg-success" : "bg-muted-foreground/50")} aria-hidden="true" />
                  <span className={"truncate " + (v.id === id ? "font-medium" : "")}>{v.name}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <p className="restaurant-venue-status mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium" data-status={status}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{label}
      </p>
    </section>
  );
}

type GuideProject = Parameters<typeof RestaurantQuickStart>[0]["project"];

/** Appens kom igång: en kompakt rad tills första stämplingen finns; hela guiden öppnas på begäran. */
export function RestaurantAppGuide({ projectId, project, checkInCount }: { projectId: string; project: GuideProject; checkInCount: number | undefined }) {
  const [checkinReady, setCheckinReady] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const read = () => setCheckinReady(readCheckinReady(projectId));
    read();
    return onCheckinReady(read);
  }, [projectId]);
  useEffect(() => { setExpanded(false); }, [projectId]);

  const guide = restaurantAppGuide({ active: !!project.active, checkInCount, checkinReady });
  if (!guide) return null;
  if (expanded) return <RestaurantQuickStart projectId={projectId} project={project} nativeApp onDismiss={() => setExpanded(false)} />;

  const method = projectCheckinMethod(project);
  const next = guide.next === "first-stamp"
    ? "Väntar på första stämplingen"
    : method === "kiosk" ? "Öppna stämpelklockan på surfplattan" : method === "mobile" ? "Sätt upp QR-skylten" : "Sätt upp QR-skylt eller stämpelklocka";
  return (
    <button type="button" onClick={() => setExpanded(true)} aria-expanded="false" className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card p-3 text-left shadow-xs transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Rocket className="h-4 w-4" aria-hidden="true" /></span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">Kom igång · {guide.done} av {guide.total} klart</span>
        <span className="block truncate text-xs text-muted-foreground">{next}</span>
      </span>
      <span className="inline-flex shrink-0 items-center text-xs font-medium text-primary">Visa<ChevronRight className="h-4 w-4" aria-hidden="true" /></span>
    </button>
  );
}
