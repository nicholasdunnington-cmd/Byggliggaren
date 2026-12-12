import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, Check, Printer, Tablet, Users, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { restaurantFeatureState, restaurantGuideSteps } from "@/lib/restaurant-features";
import { projectCheckinMethod } from "@/lib/checkin-method";
import { appNotActivatedText } from "@/lib/app-identity";
import { markCheckinReady, onCheckinReady, readCheckinReady } from "@/lib/restaurant-guide-flags";

type GuideProject = {
  name?: string | null;
  org_nr?: string | null;
  active?: boolean | null;
  restaurant_trial_end?: string | null;
  stripe_subscription_id?: string | null;
  parent_project_id?: string | null;
  scheduling_enabled?: boolean | null;
  site_brand?: string | null;
  checkin_method?: string | null;
  qr_token: string;
  kiosk_key: string;
};

function Step({ n, done, current, title, children }: { n: number; done: boolean; current: boolean; title: string; children?: ReactNode }) {
  return (
    <li className={"flex gap-3 rounded-md p-3 " + (current ? "bg-primary/5 ring-1 ring-primary/30" : "")}>
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${done ? "bg-success/15 text-success" : current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`} aria-hidden="true">
        {done ? <Check className="h-4 w-4" /> : n}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold">{title}{done && <span className="sr-only"> (klart)</span>}</h3>
        {children}
      </div>
    </li>
  );
}

/** Restaurangboken: tre korta steg från skapad verksamhet till första incheckningen. */
export function RestaurantQuickStart({ projectId, project, nativeApp, onDismiss }: {
  projectId: string;
  project: GuideProject;
  /** App Store-appen visar varken pris eller aktiveringsknapp. */
  nativeApp: boolean;
  onDismiss: () => void;
}) {
  const [checkinReady, setCheckinReady] = useState(false);
  useEffect(() => {
    const read = () => setCheckinReady(readCheckinReady(projectId));
    read();
    return onCheckinReady(read);
  }, [projectId]);

  const active = !!project.active;
  const extraSite = !!project.parent_project_id;
  const creationTrial = !!project.restaurant_trial_end;
  const trialDate = project.restaurant_trial_end ? new Date(project.restaurant_trial_end).toLocaleDateString("sv-SE") : null;
  const method = projectCheckinMethod(project);
  const scheduling = restaurantFeatureState(project).scheduling;
  const steps = restaurantGuideSteps({ active, checkinReady });
  const doneCount = steps.filter((s) => s.done).length;
  const currentKey = steps.find((s) => !s.done)?.key;
  const summary = [project.name?.trim(), project.org_nr?.trim() ? `Org.nr ${project.org_nr.trim()}` : null].filter(Boolean).join(" · ");

  return (
    <section aria-labelledby="restaurant-quick-start" className="rounded-md border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="restaurant-quick-start" className="text-lg font-semibold">Kom igång med Restaurangboken</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{doneCount} av {steps.length} klart</p>
        </div>
        <Button variant="ghost" size="sm" className="shrink-0" onClick={onDismiss} aria-label="Dölj kom igång-guiden"><X className="h-4 w-4" />Dölj</Button>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-success transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>

      <ol className="mt-4 space-y-1">
        <Step n={1} done current={false} title="Verksamheten är skapad">
          {summary && <p className="mt-0.5 truncate text-sm text-muted-foreground">{summary}</p>}
        </Step>

        <Step n={2} done={active} current={currentKey === "activate"} title={active ? creationTrial && !project.stripe_subscription_id ? "Provmånaden är igång" : "Verksamheten är aktiverad" : creationTrial ? "Provmånaden är avslutad" : extraSite ? "Aktivering via huvudverksamheten" : nativeApp ? "Aktivera verksamheten" : "Aktivera din gratis första månad"}>
          {active ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{creationTrial && !project.stripe_subscription_id ? `Incheckningen är öppen till ${trialDate}. Ingen betalning dras automatiskt. Fortsatt användning hanteras på restaurangboken.se.` : "Incheckningen är öppen."}</p>
          ) : nativeApp ? (
            <p className="mt-1 text-sm text-muted-foreground">{appNotActivatedText("personalloggen")}</p>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                {extraSite
                  ? "Stället ingår i huvudverksamhetens abonnemang och aktiveras samtidigt – ingen extra kostnad."
                  : creationTrial ? "Provmånaden är avslutad. Förläng för 849 kr/mån exkl. moms. Upp till tre verksamhetsställen ingår. Ingen bindningstid." : "Första månaden är gratis, sedan 849 kr/mån exkl. moms. Upp till tre verksamhetsställen ingår. Ingen bindningstid."}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Aktiveringen öppnar QR-koden och stämpelklockan för personalen.</p>
              <CtaPill to="/projects/$id" params={{ id: projectId }} search={{ activate: "1" }} size="sm" className="mt-3 activate-pulse" leftIcon={<Zap className="h-3.5 w-3.5" />}>
                {creationTrial ? "Förläng verksamheten" : extraSite ? "Aktivera abonnemanget" : "Aktivera gratis"}
              </CtaPill>
            </>
          )}
        </Step>

        <Step n={3} done={checkinReady} current={currentKey === "checkin"} title={method === "kiosk" ? "Öppna stämpelklockan på surfplattan" : method === "mobile" ? "Sätt upp QR-skylten" : "Sätt upp QR-skylten eller öppna stämpelklockan"}>
          <p className="mt-1 text-sm text-muted-foreground">
            {method === "kiosk"
              ? "Ställ surfplattan i köket eller vid kassan, så kan personalen börja stämpla."
              : method === "mobile"
                ? "Häng skylten vid personalingången eller i köket. Personalen skannar den med mobilen."
                : "Häng skylten där personalen går in, eller ställ en surfplatta i köket som gemensam stämpelklocka."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {method !== "kiosk" && (
              <Button asChild size="sm" variant="outline">
                <Link to="/projects/$id/print" params={{ id: projectId }} onClick={() => markCheckinReady(projectId)}><Printer className="h-4 w-4" />Skriv ut QR-skylt</Link>
              </Button>
            )}
            {method !== "mobile" && (
              <Button asChild size="sm" variant="outline">
                <Link to="/checkin/$token" params={{ token: project.qr_token }} search={{ kiosk: "1", k: project.kiosk_key }} target="_blank" rel="noopener noreferrer" onClick={() => markCheckinReady(projectId)}><Tablet className="h-4 w-4" />Öppna stämpelklocka</Link>
              </Button>
            )}
          </div>
        </Step>
      </ol>

      {active && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-sm">
          <span className="text-muted-foreground">Nästa steg:</span>
          <Link to="/projects/$id/team" params={{ id: projectId }} className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-2 hover:underline"><Users className="h-4 w-4" />Lägg till personal</Link>
          {scheduling && <Link to="/projects/$id/schema" params={{ id: projectId }} className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-2 hover:underline"><CalendarDays className="h-4 w-4" />Lägg första schemat</Link>}
        </div>
      )}
    </section>
  );
}
