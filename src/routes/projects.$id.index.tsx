import { hasWorkshopFreeMonth } from "@/lib/workshop-free-month";
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CheckinQr, projectHasLogoQr } from "@/components/CheckinQr";
import { fetchProject, fetchCheckIns } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CircleHelp, Printer } from "lucide-react";
import type { ProjectWithLocation } from "@/lib/location.types";
import { PresenceBoard } from "@/components/PresenceBoard";
import { ProjectDetailsCard } from "@/components/ProjectDetailsCard";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { futureStartDate, formatSvDate } from "@/lib/deferred-start";
import { ProjectQuickStart } from "@/components/ProjectQuickStart";
import { useAppMode } from "@/lib/app-mode";
import { RestaurantQuickStart } from "@/components/personalloggen/RestaurantQuickStart";
import { RestaurantCheckinCards } from "@/components/personalloggen/RestaurantCheckinCards";
import { RestaurantOverviewMenu } from "@/components/personalloggen/RestaurantOverviewMenu";
import { RestaurantAppGuide, RestaurantVenueCard } from "@/components/personalloggen/RestaurantAppOverview";
import { ConstructionProjectMenu } from "@/components/ConstructionProjectMenu";

export const Route = createFileRoute("/projects/$id/")({
  head: () => getSiteBrand() === "byggliggaren" ? { meta: [{ title: "Projektöversikt – Byggliggaren" }, { name: "description", content: "Projektinformation och QR-kod för incheckning på arbetsplatsen." }, { property: "og:title", content: "Projektöversikt – Byggliggaren" }, { property: "og:description", content: "Projektinformation och QR-kod för incheckning på arbetsplatsen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] } : restaurantPageHead("Översikt", "Vilka som är på plats just nu och hur personalen checkar in – egen mobil eller gemensam surfplatta."),
  component: Dashboard,
});

function Dashboard() {
  const { id } = useParams({ from: "/projects/$id/" });
  const qc = useQueryClient();
  const { data: rawProject, isLoading } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const project = rawProject as unknown as ProjectWithLocation | undefined;
  const hostBrand = getSiteBrand();
  const storedBrand = (rawProject as { site_brand?: string } | undefined)?.site_brand;
  const isPizza = hostBrand === "pizza" || storedBrand === "pizza";
  const isLoggen = hostBrand === "personalloggen" || storedBrand === "personalloggen";
  const isConstruction = !isPizza && !isLoggen;
  const { data: checkIns } = useQuery({
    queryKey: ["checkins", id],
    queryFn: () => fetchCheckIns(id),
    enabled: isConstruction || isLoggen,
  });
  const quickStartKey = `byggliggaren:quickstart-dismissed:${id}`;
  const [quickStartDismissed, setQuickStartDismissed] = useState(true);
  useEffect(() => {
    try { setQuickStartDismissed(window.localStorage.getItem(quickStartKey) === "1"); } catch { setQuickStartDismissed(false); }
  }, [quickStartKey]);
  const dismissQuickStart = () => {
    setQuickStartDismissed(true);
    try { window.localStorage.setItem(quickStartKey, "1"); } catch { /* ignore */ }
    window.dispatchEvent(new Event("byggliggaren:quickstart-dismissed"));
  };
  const nativeApp = useAppMode().native;
  const showQuickStart = isConstruction && checkIns?.length === 0 && !quickStartDismissed;
  // Restaurangboken: samma princip – guiden visas tills första incheckningen eller tills den döljs.
  const showRestaurantGuide = isLoggen && checkIns?.length === 0 && !quickStartDismissed;
  const [open, setOpen] = useState(false);
  const [kioskHelp, setKioskHelp] = useState(false);

  if (isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;

  const checkinUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/checkin/${project.qr_token}`;

  if (isConstruction && nativeApp) {
    return <div className="space-y-4">
      <ConstructionProjectMenu id={id} section="overview" industry={rawProject?.industry} addonActive={rawProject?.documents_addon_active === true} />
      {showQuickStart && project.active && <ProjectQuickStart projectId={id} active={!!project.active} startDate={project.start_date ?? null} freeMonth={hasWorkshopFreeMonth({ site_brand: hostBrand, industry: project.industry ?? null })} onEdit={() => setOpen(true)} onDismiss={dismissQuickStart} onStartDateChanged={() => qc.invalidateQueries({ queryKey: ["project", id] })} />}
      <details className="rounded-xl border border-border bg-card">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 py-3 text-sm font-semibold">Projektuppgifter</summary>
        <ProjectDetailsCard id={id} project={project} open={open} onOpenChange={setOpen} className="min-w-0 px-4 pb-4" />
      </details>
    </div>;
  }

  // Restaurangbokens app: verksamhetskort, arbetsverktyg och en kompakt kom igång-rad tills första stämplingen finns.
  if (isLoggen && nativeApp) {
    return (
      <div className="space-y-5">
        <RestaurantVenueCard project={rawProject as never} />
        <section aria-labelledby="tools-title">
          <h2 id="tools-title" className="mb-3 text-base font-semibold">Arbetsverktyg</h2>
          <RestaurantOverviewMenu id={id} scheduling={rawProject?.scheduling_enabled !== false} selfcheck={rawProject?.selfcheck_enabled !== false} />
        </section>
        <RestaurantAppGuide projectId={id} project={rawProject as never} checkInCount={checkIns?.length} />
        <section aria-labelledby="presence-title" className="rounded-xl border border-border bg-card p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="presence-title" className="text-base font-semibold">På plats just nu</h2>
            <span className="text-xs text-muted-foreground">svensk tid</span>
          </div>
          <PresenceBoard projectId={id} compactEmpty />
        </section>
        <Link to="/projects/$id/incheckning" params={{ id }} className="block py-2 text-sm font-medium text-primary underline-offset-4 hover:underline">QR-skylt och stämpelklocka →</Link>
      </div>
    );
  }

  // Restaurangbokens webb och sparade webbapp behåller dagens översikt.
  if (isLoggen) {
    return (
      <div className="space-y-6">
        {showRestaurantGuide && <RestaurantQuickStart projectId={id} project={rawProject as never} nativeApp={nativeApp} onDismiss={dismissQuickStart} />}
        <section aria-labelledby="presence-title" className="rounded-md border border-border bg-card p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="presence-title" className="text-base font-semibold">På plats just nu</h2>
            <span className="text-xs text-muted-foreground">svensk tid</span>
          </div>
          <PresenceBoard projectId={id} />
        </section>
        <RestaurantCheckinCards projectId={id} project={project} checkinUrl={checkinUrl} nativeApp={nativeApp} />
      </div>
    );
  }

  return (
    <div className={showQuickStart ? "flex flex-col gap-6" : "space-y-6"}>
      {showQuickStart && !(nativeApp && !project?.active) && <ProjectQuickStart projectId={id} active={!!project?.active} startDate={project?.start_date ?? null} freeMonth={hasWorkshopFreeMonth({ site_brand: getSiteBrand(), industry: project?.industry ?? null })} onEdit={() => setOpen(true)} onDismiss={dismissQuickStart} onStartDateChanged={() => qc.invalidateQueries({ queryKey: ["project", id] })} />}
      {!isConstruction && <div className="border border-border rounded-md bg-card p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Status i verksamheten</h2>
          <span className="text-xs text-muted-foreground">svensk tid</span>
        </div>
        <PresenceBoard projectId={id} />
      </div>}

      <div className={`grid md:grid-cols-2 gap-6 ${showQuickStart ? "order-1" : ""}`}>
        <ProjectDetailsCard id={id} project={project} open={open} onOpenChange={setOpen} className={isConstruction ? "min-w-0 order-2" : "border border-border rounded-md bg-card p-6"} />

        <div className={isConstruction ? "min-w-0 flex flex-col items-center bg-surface p-4 sm:p-6 order-1" : "border border-border rounded-md bg-card p-6 flex flex-col items-center"}>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4 self-start">{isConstruction ? "Incheckning på bygget" : "QR-kod"}</h2>
          <div className="bg-white p-4 border border-border rounded-sm">
            <CheckinQr value={checkinUrl} size={220} withLogo={isPizza || projectHasLogoQr(project.created_at)} brand={isPizza ? "pizza" : "byggliggaren"} />
          </div>
          <a href={checkinUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-3 break-all text-center">{checkinUrl}</a>
          {isConstruction && <div className="mt-2 flex items-center justify-center gap-1">
            <Button asChild variant="link" size="sm" className="h-auto px-0 py-1 text-xs font-normal text-muted-foreground"><Link to="/checkin/$token" params={{ token: project.qr_token }} search={{ kiosk: "1" }} target="_blank" rel="noopener noreferrer">Öppna som stämpelklocka</Link></Button>
            <Popover open={kioskHelp} onOpenChange={setKioskHelp}>
              <PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" aria-label="Om stämpelklocka på surfplatta" onMouseEnter={() => setKioskHelp(true)}><CircleHelp className="h-3.5 w-3.5" /></Button></PopoverTrigger>
              <PopoverContent className="text-xs" onMouseLeave={() => setKioskHelp(false)}>För en gemensam iPad eller surfplatta på arbetsplatsen där personalen kan checka in och ut.</PopoverContent>
            </Popover>
          </div>}
          <Link to="/projects/$id/print" params={{ id }} className="mt-4 w-full">
            <Button variant={isConstruction ? "default" : "outline"} className="w-full"><Printer className="h-4 w-4 mr-2" />Skriv ut QR-skylt</Button>
          </Link>
          {!project.active && (() => {
            const start = futureStartDate(project.start_date);
            return (
              <p className="mt-3 w-full rounded-md bg-primary/10 px-3 py-2 text-xs text-foreground">
                {start && !nativeApp
                  ? `Vill du ha skylten klar till starten? Aktivera nu och skriv ut direkt – månadsperioden börjar först ${formatSvDate(start)}.`
                  : "QR-koden fungerar för incheckning först när projektet är aktiverat."}
              </p>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
