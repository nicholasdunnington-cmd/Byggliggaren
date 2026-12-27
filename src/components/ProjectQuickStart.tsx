import { Link } from "@tanstack/react-router";
import { Check, Pencil, Printer, Users, X, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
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

export function ProjectQuickStart({ projectId, active, startDate, freeMonth = false, compact = false, onEdit, onDismiss, onStartDateChanged }: {
  projectId: string; active: boolean; startDate: string | null; freeMonth?: boolean; compact?: boolean; onEdit: () => void; onDismiss: () => void; onStartDateChanged: () => void;
}) {
  const startMs = startDate ? new Date(`${startDate}T00:00:00Z`).getTime() : NaN;
  const deferred = Number.isFinite(startMs) && startMs > Date.now();
  const prettyStart = deferred ? new Date(startMs).toLocaleDateString("sv-SE", { day: "numeric", month: "long" }) : "";
  const content = (
    <section aria-labelledby="project-quick-start" className={compact ? "construction-quick-start pb-3" : "border-b border-border pb-6"}>
      <div className="flex items-start justify-between gap-3">
        <h2 id="project-quick-start" className={compact ? "sr-only" : "text-lg font-semibold"}>Kom igång med projektet</h2>
        <Button variant="ghost" size="sm" onClick={onDismiss} aria-label="Dölj kom igång-guiden"><X className="h-4 w-4" />Dölj</Button>
      </div>
      <ol className="mt-4 grid gap-5 md:grid-cols-2">
        <Step n={1} title="Kontrollera projektuppgifterna">
          <p className="mt-1 text-sm text-muted-foreground">Adress, byggherre och byggarbetsplatsens ID från Skatteverket.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={onEdit}><Pencil className="h-4 w-4" />Projektuppgifter</Button>
        </Step>
        <Step n={2} done={active} title="Aktivera projektet">
          {active ? (
            <p className="mt-1 text-sm text-muted-foreground">Projektet är aktiverat{deferred ? `. Incheckning öppnar och ${freeMonth ? "gratismånaden" : "den betalda månaden"} börjar räknas ${prettyStart}.` : " och incheckning via QR är öppen."}</p>
          ) : deferred ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">Du kan aktivera redan nu så att allt är förberett. Incheckningen öppnar och {freeMonth ? "gratismånaden" : "din betalda månad"} börjar räknas först på startdatumet {prettyStart} – tiden fram till dess kostar inget extra.</p>
              <p className="mt-1 text-xs text-muted-foreground">{freeMonth ? "Första månaden gratis – 0 kr idag. Därefter 299 kr/mån exkl. moms (373,75 kr inkl. moms), första dragningen 30 dagar efter startdatumet." : "299 kr/mån exkl. moms (373,75 kr inkl. moms) dras idag. Nästa dragning sker 30 dagar efter startdatumet."} Avsluta när du vill.</p>
              <CtaPill to="/projects/$id" params={{ id: projectId }} search={{ activate: "1" }} size="sm" className="mt-3 activate-pulse">Aktivera &amp; förbered</CtaPill>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted-foreground">Aktivera projektet för att öppna in- och utcheckning via QR. {freeMonth ? "Första månaden gratis, därefter 299 kr/mån exkl. moms (373,75 kr inkl. moms)." : "299 kr/mån exkl. moms (373,75 kr inkl. moms)."} Avsluta när du vill.</p>
              <CtaPill to="/projects/$id" params={{ id: projectId }} search={{ activate: "1" }} size="sm" className="mt-3 activate-pulse">Aktivera projekt</CtaPill>
            </>
          )}
        </Step>
        <Step n={3} title="Sätt upp QR-skylten på bygget">
          <p className="mt-1 text-sm text-muted-foreground">Personalen skannar koden för att checka in och ut.</p>
          <Button asChild size="sm" variant="outline" className="mt-3"><Link to="/projects/$id/print" params={{ id: projectId }}><Printer className="h-4 w-4" />{compact ? "QR-skylt" : "Skriv ut QR-skylt"}</Link></Button>
        </Step>
        <Step n={4} title="Lägg till företag och personal">
          <p className="mt-1 text-sm text-muted-foreground">Lägg in dem i förväg, eller låt personalen registrera sig via QR-koden.</p>
          <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/projects/$id/team" params={{ id: projectId }}><Users className="h-4 w-4" />{compact ? "Personer & företag" : "Företag och personal"}</Link></Button>
        </Step>
      </ol>
    </section>
  );
  return compact && active ? <details className="construction-guide border-y border-border">
    <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 py-2 text-sm font-semibold">Kom igång med projektet<ChevronDown className="h-4 w-4" aria-hidden="true" /></summary>
    {content}
  </details> : content;
}
