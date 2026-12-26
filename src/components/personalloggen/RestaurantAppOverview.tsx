import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronRight, Loader2, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startRestaurantTrial } from "@/lib/restaurant-trial.functions";
import { RESTAURANT_TRIAL_DAYS, restaurantAppGuide, restaurantVenueStatus } from "@/lib/restaurant-features";
import { projectCheckinMethod } from "@/lib/checkin-method";
import { onCheckinReady, readCheckinReady } from "@/lib/restaurant-guide-flags";
import { RestaurantQuickStart } from "@/components/personalloggen/RestaurantQuickStart";

type CardProject = { name?: string | null; address?: string | null; active?: boolean | null; restaurant_trial_end?: string | null; stripe_subscription_id?: string | null };

/** Appens översikt: mörkt kort som visar vilken verksamhet man är i och dess status. Byte sker via Verksamheter. */
export function RestaurantVenueCard({ project }: { project: CardProject }) {
  const status = restaurantVenueStatus(project);
  const trialDate = project.restaurant_trial_end ? new Date(project.restaurant_trial_end).toLocaleDateString("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" }).replace(/\.$/, "") : null;
  const label = status === "trial" ? `Provmånad${trialDate ? ` till ${trialDate}` : ""}` : status === "active" ? "Aktiv" : status === "paused" ? "Pausad" : "Inte aktiverad";
  return (
    <section aria-label="Aktuell verksamhet" className="restaurant-venue-card rounded-2xl p-4">
      <p className="text-xs font-medium uppercase tracking-wide opacity-70">Aktuell verksamhet</p>
      <h1 className="mt-1 truncate text-xl font-semibold">{project.name ?? "…"}</h1>
      {project.address && <p className="mt-0.5 truncate text-sm opacity-75">{project.address}</p>}
      <p className="restaurant-venue-status mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium" data-status={status}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{label}
      </p>
    </section>
  );
}

/** Appen: ägaren startar gratis provmånad för en verksamhet som aldrig varit igång. Inget pris, inget kort, inget köp. */
export function RestaurantTrialStart({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const start = useServerFn(startRestaurantTrial);
  const mutation = useMutation({
    mutationFn: () => start({ data: { projectId } }),
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["project", projectId] }), qc.invalidateQueries({ queryKey: ["projects"] })]);
      toast.success("Provmånaden är igång");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Provmånaden kunde inte startas. Försök igen."),
  });
  return (
    <section aria-labelledby="trial-start-title" className="mb-3 rounded-xl border border-border bg-card p-4">
      <h2 id="trial-start-title" className="text-base font-semibold">Starta gratis provmånad</h2>
      <p className="mt-1 text-sm text-muted-foreground">Prova verksamheten i {RESTAURANT_TRIAL_DAYS} dagar. Inget kort behövs och ingen betalning görs i appen.</p>
      <Button className="mt-3 w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
        {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}Starta provmånaden
      </Button>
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
