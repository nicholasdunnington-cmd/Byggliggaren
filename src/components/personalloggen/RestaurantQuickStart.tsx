import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Check, Pencil, Printer, Users, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { supabase } from "@/integrations/supabase/client";
import { RestaurantFeaturePicker } from "@/components/personalloggen/RestaurantFeaturePicker";
import { restaurantFeatureState, restaurantGuideSteps } from "@/lib/restaurant-features";

type GuideProject = {
  name?: string | null;
  address?: string | null;
  org_nr?: string | null;
  active?: boolean | null;
  parent_project_id?: string | null;
  scheduling_enabled?: boolean | null;
  payroll_enabled?: boolean | null;
  phonebook_enabled?: boolean | null;
  capture_location?: boolean | null;
  location_radius_meters?: number | null;
};

const chosenKey = (id: string) => `restaurangboken:features-chosen:${id}`;
const qrKey = (id: string) => `restaurangboken:qr-printed:${id}`;

function readFlag(key: string) {
  try { return window.localStorage.getItem(key) === "1"; } catch { return false; }
}
function setFlag(key: string) {
  try { window.localStorage.setItem(key, "1"); } catch { /* ignore */ }
}

function Step({ n, done, title, children }: { n: number; done: boolean; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${done ? "bg-success/15 text-success" : "bg-primary/10 text-primary"}`} aria-hidden="true">
        {done ? <Check className="h-4 w-4" /> : n}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold">{title}{done && <span className="sr-only"> (klart)</span>}</h3>
        {children}
      </div>
    </li>
  );
}

/** Restaurangboken: guide de första gångerna så att uppstarten blir enkel. */
export function RestaurantQuickStart({ projectId, project, onEdit, onDismiss }: {
  projectId: string;
  project: GuideProject;
  onEdit: () => void;
  onDismiss: () => void;
}) {
  const [featuresChosen, setFeaturesChosen] = useState(false);
  const [qrPrinted, setQrPrinted] = useState(false);
  useEffect(() => {
    setFeaturesChosen(readFlag(chosenKey(projectId)));
    setQrPrinted(readFlag(qrKey(projectId)));
  }, [projectId]);

  const { data: counts } = useQuery({
    queryKey: ["restaurant-guide", projectId],
    queryFn: async () => {
      const [staff, shifts] = await Promise.all([
        supabase.from("employees").select("id, companies!inner(project_id)", { count: "exact", head: true }).eq("companies.project_id", projectId),
        supabase.from("shifts").select("id", { count: "exact", head: true }).eq("project_id", projectId),
      ]);
      return { staff: staff.count ?? 0, shifts: shifts.count ?? 0 };
    },
  });

  const features = restaurantFeatureState(project);
  const extraSite = !!project.parent_project_id;
  const steps = restaurantGuideSteps({
    details: !!(project.name?.trim() && project.address?.trim() && project.org_nr?.trim()),
    featuresChosen,
    active: !!project.active,
    staff: counts?.staff ?? 0,
    qrPrinted,
    scheduling: features.scheduling,
    shifts: counts?.shifts ?? 0,
  });
  const done = (key: string) => steps.find((s) => s.key === key)?.done ?? false;
  const doneCount = steps.filter((s) => s.done).length;
  const markChosen = () => { setFlag(chosenKey(projectId)); setFeaturesChosen(true); };
  let n = 0;

  return (
    <section aria-labelledby="restaurant-quick-start" className="rounded-md border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="restaurant-quick-start" className="text-lg font-semibold">Kom igång med Restaurangboken</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{doneCount} av {steps.length} klart – det tar bara några minuter.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onDismiss} aria-label="Dölj kom igång-guiden"><X className="h-4 w-4" />Dölj</Button>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-success transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>
      <p className="mt-3 rounded-md bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Ingen anmälan till Skatteverket behövs.</span> Restauranger, caféer och pizzerior anmäler inte sin personalliggare – den ska bara föras varje dag från första arbetspasset och kunna visas i lokalen vid ett kontrollbesök. Inget behöver heller avanmälas när verksamheten upphör.
      </p>

      <ol className="mt-5 space-y-5">
        <Step n={++n} done={done("details")} title="Kontrollera uppgifterna">
          <p className="mt-1 text-sm text-muted-foreground">Namn, adress och organisationsnummer – de syns i personalliggaren vid Skatteverkets kontrollbesök.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={onEdit}><Pencil className="h-4 w-4" />Verksamhetsuppgifter</Button>
        </Step>

        <Step n={++n} done={done("features")} title="Välj vilka funktioner ni vill använda">
          <p className="mt-1 mb-3 text-sm text-muted-foreground">Klicka på en ruta för att slå på eller av. Ni kan ändra när som helst under Inställningar → Funktioner.</p>
          <RestaurantFeaturePicker projectId={projectId} project={project} onChanged={markChosen} />
          {!featuresChosen && (
            <Button size="sm" variant="outline" className="mt-3" onClick={markChosen}><Check className="h-4 w-4" />Det ser bra ut</Button>
          )}
        </Step>

        <Step n={++n} done={done("activate")} title={extraSite ? "Aktivering via huvudverksamheten" : "Aktivera verksamheten"}>
          {project.active ? (
            <p className="mt-1 text-sm text-muted-foreground">Verksamheten är aktiverad och incheckningen via QR-koden är öppen.</p>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                {extraSite
                  ? "Stället ingår i huvudverksamhetens abonnemang och aktiveras samtidigt – ingen extra kostnad."
                  : "Första månaden är gratis, sedan 849 kr/mån exkl. moms. Upp till tre verksamhetsställen ingår. Ingen bindningstid."}
              </p>
              <CtaPill to="/projects/$id" params={{ id: projectId }} search={{ activate: "1" }} size="sm" className="mt-3 activate-pulse" leftIcon={<Zap className="h-3.5 w-3.5" />}>
                {extraSite ? "Aktivera abonnemanget" : "Aktivera gratis"}
              </CtaPill>
            </>
          )}
        </Step>

        <Step n={++n} done={done("staff")} title="Lägg till personalen">
          <p className="mt-1 text-sm text-muted-foreground">Lägg in dem nu, skanna ID-kort, eller låt var och en registrera sig själv första gången de skannar QR-koden.</p>
          <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/projects/$id/team" params={{ id: projectId }}><Users className="h-4 w-4" />Personal</Link></Button>
        </Step>

        <Step n={++n} done={done("qr")} title="Sätt upp QR-skylten">
          <p className="mt-1 text-sm text-muted-foreground">Häng skylten vid personalingången eller i köket. Personalen checkar in och ut med mobilen – ingen app behövs.</p>
          <Button asChild size="sm" variant="outline" className="mt-3">
            <Link to="/projects/$id/print" params={{ id: projectId }} onClick={() => setFlag(qrKey(projectId))}><Printer className="h-4 w-4" />Skriv ut QR-skylt</Link>
          </Button>
        </Step>

        {features.scheduling && (
          <Step n={++n} done={done("schedule")} title="Lägg upp första schemat">
            <p className="mt-1 text-sm text-muted-foreground">Planera veckans pass och publicera – personalen ser sitt schema i mobilen.</p>
            <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/projects/$id/schema" params={{ id: projectId }}><CalendarDays className="h-4 w-4" />Schema</Link></Button>
          </Step>
        )}
      </ol>
    </section>
  );
}
