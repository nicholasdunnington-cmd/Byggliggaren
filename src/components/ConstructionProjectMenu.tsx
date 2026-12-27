import { Link, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users, Building2, Clock3, ShieldCheck, Settings2, QrCode, History, ClipboardCheck, NotebookPen, Plug, LockKeyhole, CircleCheck, ChevronRight } from "lucide-react";
import { constructionMenuItems, constructionMenuTitles, type ConstructionMenuSection } from "@/lib/construction-app-menu";
import { fetchProject } from "@/lib/queries";
import { useAppMode } from "@/lib/app-mode";
import { getSiteBrand } from "@/lib/site-brand";

const icons = { people: Users, team: Building2, time: Clock3, work: ShieldCheck, settings: Settings2, qr: QrCode, history: History, inspection: ClipboardCheck, diary: NotebookPen, integration: Plug, access: LockKeyhole, status: CircleCheck };

export function ConstructionProjectMenu({ id, section, industry, addonActive = false }: { id: string; section: ConstructionMenuSection; industry?: string | null; addonActive?: boolean }) {
  const items = constructionMenuItems(section, industry, addonActive);
  const orderedItems = section === "overview"
    ? [...items.filter(item => item.icon === "people" || item.icon === "qr"), ...items.filter(item => item.icon !== "people" && item.icon !== "qr")]
    : items;
  return <nav aria-label={constructionMenuTitles[section]} className="construction-menu-grid grid grid-cols-2 gap-3">
    {orderedItems.map(({ to, label, icon }) => {
      const Icon = icons[icon];
      return <Link key={to} to={to} params={{ id }} className="construction-menu-block flex min-w-0 flex-col border bg-card p-4 text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="construction-menu-icon flex h-8 w-8 shrink-0 items-center justify-center"><Icon className="h-6 w-6" aria-hidden="true" /></span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>
        <span className="construction-menu-label font-semibold leading-snug">{label === "Entreprenaddagbok" ? <>Entreprenad{"\u00ad"}dagbok</> : label}</span>
      </Link>;
    })}
  </nav>;
}

export function ConstructionSectionMenu({ id, section }: { id: string; section: Exclude<ConstructionMenuSection, "overview"> }) {
  const mode = useAppMode();
  const brand = getSiteBrand();
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id), enabled: mode.native && brand === "byggliggaren" });
  if (!mode.ready) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  if (!mode.native || brand !== "byggliggaren") return <Navigate to={section === "time" ? "/projects/$id/timmar" : section === "settings" ? "/projects/$id/autologout" : "/projects/$id/dokument"} params={{ id }} replace />;
  if (!project) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  if (section === "work" && (project.industry ?? "bygg") !== "bygg") return <Navigate to="/projects/$id" params={{ id }} replace />;
  return <section className="space-y-3">
    <h2 className="text-lg font-semibold">{constructionMenuTitles[section]}</h2>
    <ConstructionProjectMenu id={id} section={section} industry={project.industry} addonActive={project.documents_addon_active === true} />
  </section>;
}