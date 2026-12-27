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
  return <nav aria-label={constructionMenuTitles[section]} className="grid grid-cols-2 gap-3 lg:grid-cols-3">
    {items.map(({ to, label, description, icon }) => {
      const Icon = icons[icon];
      return <Link key={to} to={to} params={{ id }} className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-3 text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>
        <span className="text-sm font-semibold leading-snug">{label}</span>
        <span className="mt-1 text-xs leading-snug text-muted-foreground">{description}</span>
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