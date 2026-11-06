import { Link } from "@tanstack/react-router";
import { Check, Pencil, Printer, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { supabase } from "@/integrations/supabase/client";
import type { ReactNode } from "react";

function Step({ n, done, title, children }: { n: number; done?: boolean; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${done ? "bg-success/15 text-success" : "bg-primary/10 text-primary"}`} aria-hidden="true">
        {done ? <Check className="h-4 w-4" /> : n}
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold">{title}{done && <span className="sr-only"> (klart)</span>}</h3>
        {children}
      </div>
    </li>
  );
}

export function ProjectQuickStart({ projectId, active, startDate, onEdit, onDismiss, onStartDateChanged }: {
  projectId: string; active: boolean; startDate: string | null; onEdit: () => void; onDismiss: () => void; onStartDateChanged: () => void;
}) {
  const startMs = startDate ? new Date(`${startDate}T00:00:00Z`).getTime() : NaN;
  const deferred = Number.isFinite(startMs) && startMs > Date.now();
  const prettyStart = deferred ? new Date(startMs).toLocaleDateString("sv-SE", { day: "numeric", month: "long" }) : "";
  const onDate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { error } = await supabase.from("projects").update({ start_date: e.target.value || null }).eq("id", projectId);
    if (error) return toast.error(error.message);
    toast.success("Startdatum uppdaterat");
    onStartDateChanged();
  };
  return (
    <section aria-labelledby="project-quick-start" className="border-b border-border pb-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="project-quick-start" className="text-lg font-semibold">Kom igång med projektet</h2>
        <Button variant="ghost" size="sm" onClick={onDismiss} aria-label="Dölj kom igång-guiden"><X className="h-4 w-4" />Dölj</Button>
      </div>
      <ol className="mt-4 grid gap-5 md:grid-cols-2">
        <Step n={1} title="Kontrollera projektuppgifterna">
          <p className="mt-1 text-sm text-muted-foreground">Adress, byggherre och byggarbetsplatsens ID från Skatteverket.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={onEdit}><Pencil className="h-4 w-4" />Projektuppgifter</Button>
        </Step>
        <Step n={2} done={active} title="Aktivera projektet">
          {active ? (
            <p className="mt-1 text-sm text-muted-foreground">Projektet är aktiverat{deferred ? `. Incheckning öppnar och den betalda månaden börjar räknas ${prettyStart}.` : " och incheckning via QR är öppen."}</p>
          ) : deferred ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">Du kan aktivera redan nu så att allt är förberett. Incheckningen öppnar och din betalda månad börjar räknas först på startdatumet {prettyStart} – tiden fram till dess kostar inget extra.</p>
              <p className="mt-1 text-xs text-muted-foreground">299 kr/mån exkl. moms (373,75 kr inkl. moms) dras idag. Nästa dragning sker 30 dagar efter startdatumet. Avsluta när du vill.</p>
              <CtaPill to="/projects/$id" params={{ id: projectId }} search={{ activate: "1" }} size="sm" className="mt-3 activate-pulse">Aktivera &amp; förbered</CtaPill>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted-foreground">Aktivera projektet för att öppna in- och utcheckning via QR. 299 kr/mån exkl. moms (373,75 kr inkl. moms). Avsluta när du vill.</p>
              <CtaPill to="/projects/$id" params={{ id: projectId }} search={{ activate: "1" }} size="sm" className="mt-3 activate-pulse">Aktivera projekt</CtaPill>
            </>
          )}
          {!active && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label htmlFor="quickstart-start-date" className="text-xs text-muted-foreground">Startdatum:</label>
              <input id="quickstart-start-date" type="date" defaultValue={startDate ?? ""} onChange={onDate} className="h-8 rounded-sm border border-border bg-background px-2 text-sm" />
            </div>
          )}
        </Step>
        <Step n={3} title="Sätt upp QR-skylten på bygget">
          <p className="mt-1 text-sm text-muted-foreground">Personalen skannar koden för att checka in och ut.</p>
          <Button asChild size="sm" variant="outline" className="mt-3"><Link to="/projects/$id/print" params={{ id: projectId }}><Printer className="h-4 w-4" />Skriv ut QR-skylt</Link></Button>
        </Step>
        <Step n={4} title="Lägg till företag och personal">
          <p className="mt-1 text-sm text-muted-foreground">Lägg in dem i förväg, eller låt personalen registrera sig via QR-koden.</p>
          <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/projects/$id/team" params={{ id: projectId }}><Users className="h-4 w-4" />Företag och personal</Link></Button>
        </Step>
      </ol>
    </section>
  );
}
