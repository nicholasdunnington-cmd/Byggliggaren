import { Link } from "@tanstack/react-router";
import { Pencil, Printer, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ProjectQuickStart({ projectId, onEdit, onDismiss }: { projectId: string; onEdit: () => void; onDismiss: () => void }) {
  return (
    <section aria-labelledby="project-quick-start" className="border-b border-border pb-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="project-quick-start" className="text-lg font-semibold">Kom igång med projektet</h2>
        <Button variant="ghost" size="sm" onClick={onDismiss} aria-label="Dölj kom igång-guiden"><X className="h-4 w-4" />Dölj</Button>
      </div>
      <ol className="mt-4 grid gap-5 md:grid-cols-3">
        <li className="flex gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary" aria-hidden="true">1</span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Kontrollera projektuppgifterna</h3>
            <p className="mt-1 text-sm text-muted-foreground">Adress, byggherre och byggarbetsplatsens ID från Skatteverket.</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={onEdit}><Pencil className="h-4 w-4" />Projektuppgifter</Button>
          </div>
        </li>
        <li className="flex gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary" aria-hidden="true">2</span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Sätt upp QR-skylten på bygget</h3>
            <p className="mt-1 text-sm text-muted-foreground">Personalen skannar koden för att checka in och ut.</p>
            <Button asChild size="sm" className="mt-3"><Link to="/projects/$id/print" params={{ id: projectId }}><Printer className="h-4 w-4" />Skriv ut QR-skylt</Link></Button>
          </div>
        </li>
        <li className="flex gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary" aria-hidden="true">3</span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Lägg till företag och personal</h3>
            <p className="mt-1 text-sm text-muted-foreground">Lägg in dem i förväg, eller låt personalen registrera sig via QR-koden.</p>
            <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/projects/$id/team" params={{ id: projectId }}><Users className="h-4 w-4" />Företag och personal</Link></Button>
          </div>
        </li>
      </ol>
    </section>
  );
}