import { Link, useRouterState } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";

const tabs = [
  { to: "/projects/$id", label: "Översikt", exact: true },
  { to: "/projects/$id/team", label: "Personer & företag", exact: false },
  { to: "/projects/$id/live", label: "På plats", exact: false },
  { to: "/projects/$id/history", label: "Historik", exact: false },
  { to: "/projects/$id/timmar", label: "Arbetade timmar", exact: false },
  { to: "/projects/$id/inspection", label: "Inspektion", exact: false },
  { to: "/projects/$id/autologout", label: "Inställningar stämpelklocka", exact: false },
  { to: "/projects/$id/dokument", label: "Obligatoriska dokument", exact: false },

  { to: "/projects/$id/integrationer", label: "Integrationspartners", exact: false },
  { to: "/projects/$id/access", label: "Behörigheter", exact: false },
] as const;

const activeClass = "border-primary text-foreground";
const inactiveClass = "border-transparent text-muted-foreground hover:text-foreground";

export function ProjectTabs({ id, industry, scheduling = true }: { id: string; industry?: string | null; scheduling?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const partnerActive = pathname.includes("/fortnox") || pathname.includes("/bokio") || pathname.includes("/spiris");
  // Obligatoriska dokument är en byggspecifik funktion (arbetsmiljöplan, F-skattebevis m.m.)
  const brand = getSiteBrand();
  const isPizza = brand === "pizza";
  const isLoggen = brand === "personalloggen";
  const visibleTabs = [
    // Schemaläggning finns bara i restaurangboken.se.
    ...(isLoggen ? [{ to: "/projects/$id/schema", label: scheduling ? "Schema" : "Tidrapportering", exact: false } as const] : []),
    ...tabs,
  ].filter((t) => {
    if (t.to === "/projects/$id/dokument") return (industry ?? "bygg") === "bygg" && !isPizza && !isLoggen;
    // Pizzaregistret och restaurangboken.se har inga integrationer.
    if (t.to === "/projects/$id/integrationer") return !isPizza && !isLoggen;
    return true;
  });

  return (
    <nav className="border-b border-border no-print -mx-4 px-4 mb-6 overflow-x-auto">
      <div className="flex gap-1 min-w-max">
        {visibleTabs.map((t) => {
          const forceActive = t.to === "/projects/$id/integrationer" && partnerActive;
          return (
            <Link
              key={t.to}
              to={t.to}
              params={{ id }}
              activeOptions={{ exact: t.exact }}
              activeProps={{ className: activeClass }}
              inactiveProps={{ className: forceActive ? activeClass : inactiveClass }}
              className="px-3 py-2.5 text-sm font-medium border-b-2 transition-colors"
            >
              {isLoggen && t.to === "/projects/$id/team" ? "Personal" : t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
