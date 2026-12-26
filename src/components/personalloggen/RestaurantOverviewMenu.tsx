import { Link } from "@tanstack/react-router";
import { CalendarDays, Users, Clock3, ClipboardCheck, Settings2, Store, ChevronRight } from "lucide-react";

/** Samma sidor som flikraden, som större genvägar på Restaurangbokens översikt. */
export function RestaurantOverviewMenu({ id, scheduling, selfcheck }: { id: string; scheduling: boolean; selfcheck: boolean }) {
  const items = [
    { to: "/projects/$id/schema", label: scheduling ? "Schema" : "Tidrapportering", description: scheduling ? "Pass och lediga pass" : "Arbetad tid och godkännande", icon: CalendarDays },
    { to: "/projects/$id/team", label: "Personal", description: "Medarbetare och roller", icon: Users },
    { to: "/projects/$id/tid", label: "Tid & liggare", description: "Timmar, stämplingar och kontroll", icon: Clock3 },
    ...(selfcheck ? [{ to: "/projects/$id/egenkontroll", label: "Egenkontroll", description: "Dagliga rutiner", icon: ClipboardCheck } as const] : []),
    { to: "/projects/$id/installningar", label: "Inställningar", description: "Verksamhet och funktioner", icon: Settings2 },
    { to: "/projekt", label: "Verksamheter", description: "Alla dina restauranger", icon: Store },
  ] as const;

  return (
    <nav aria-label="Verksamhetsmeny" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {items.map(({ to, label, description, icon: Icon }) => (
        <Link key={to} to={to} params={{ id }} className="group flex min-w-0 flex-col rounded-xl border border-border bg-card p-4 text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold leading-snug sm:text-base">{label}</span>
          <span className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{description}</span>
        </Link>
      ))}
    </nav>
  );
}