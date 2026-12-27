import { Link, Navigate } from "@tanstack/react-router";
import { Building2, Settings2, MapPin, ShieldCheck, CircleCheck, Clock3, History, ClipboardCheck, ChevronRight, FileSpreadsheet, QrCode } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchProject } from "@/lib/queries";
import { useAppMode } from "@/lib/app-mode";
import { getSiteBrand } from "@/lib/site-brand";

const timeItems = [
  { to: "/projects/$id/timmar", label: "Arbetade timmar", description: "Summering och underlag", icon: Clock3 },
  { to: "/projects/$id/history", label: "Stämplingar", description: "In- och utcheckningar", icon: History },
  { to: "/projects/$id/inspection", label: "Kontrollbesök", description: "Personalliggare för kontroll", icon: ClipboardCheck },
  { to: "/projects/$id/loneunderlag", label: "Löneunderlag med OB", description: "Månadsunderlag och lönefil", icon: FileSpreadsheet },
] as const;
const settingsItems = [
  { to: "/projects/$id/uppgifter", label: "Verksamhet", description: "Namn, adress och företagsuppgifter", icon: Building2 },
  { to: "/projects/$id/incheckning", label: "Incheckning & QR-skylt", description: "Egen mobil, surfplatta och skylt", icon: QrCode },
  { to: "/projects/$id/funktioner", label: "Funktioner", description: "Schema, egenkontroll och andra val", icon: Settings2 },
  { to: "/projects/$id/autologout", label: "Utcheckning & plats", description: "Regler och platskontroll", icon: MapPin },
  { to: "/projects/$id/access", label: "Behörigheter", description: "Vem får administrera verksamheten", icon: ShieldCheck },
  { to: "/projects/$id/abonnemang", label: "Verksamhetsstatus", description: "Aktiv, provmånad eller pausad", icon: CircleCheck },
] as const;

/** Bara navigationen skiljer sig; formulär, rapporter och behörigheter återanvänds. */
export function RestaurantSectionMenu({ id, section }: { id: string; section: "time" | "settings" }) {
  const mode = useAppMode();
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id), enabled: mode.native && section === "time" && getSiteBrand() === "personalloggen" });
  if (!mode.ready) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  if (!mode.native || getSiteBrand() !== "personalloggen") return <Navigate to={section === "time" ? "/projects/$id/timmar" : "/projects/$id/uppgifter"} params={{ id }} replace />;
  const title = section === "time" ? "Tid & liggare" : "Inställningar";
  const items = section === "time" ? timeItems.filter(item => item.to !== "/projects/$id/loneunderlag" || project?.payroll_enabled !== false) : settingsItems;
  return <section className="space-y-4">
    <h2 className="text-xl font-semibold">{title}</h2>
    <nav aria-label={title} className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {items.map(({ to, label, description, icon: Icon }) => <Link key={to} to={to} params={{ id }} className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-4 text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>
        <span className="text-sm font-semibold leading-snug sm:text-base">{label}</span>
        <span className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{description}</span>
      </Link>)}
    </nav>
  </section>;
}