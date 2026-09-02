import { Link } from "@tanstack/react-router";

const tabs = [
  { to: "/projects/$id", label: "Översikt", exact: true },
  { to: "/projects/$id/team", label: "Personer & företag", exact: false },
  { to: "/projects/$id/live", label: "På plats", exact: false },
  { to: "/projects/$id/history", label: "Historik", exact: false },
  { to: "/projects/$id/inspection", label: "Inspektion", exact: false },
  { to: "/projects/$id/autologout", label: "Inställningar stämpelklocka", exact: false },
  { to: "/projects/$id/fortnox", label: "Fortnox", exact: false },
  { to: "/projects/$id/bokio", label: "Bokio", exact: false },
  { to: "/projects/$id/access", label: "Behörigheter", exact: false },

] as const;


export function ProjectTabs({ id }: { id: string }) {
  return (
    <nav className="border-b border-border no-print -mx-4 px-4 mb-6 overflow-x-auto">
      <div className="flex gap-1 min-w-max">
        {tabs.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            params={{ id }}
            activeOptions={{ exact: t.exact }}
            activeProps={{ className: "border-primary text-foreground" }}
            inactiveProps={{ className: "border-transparent text-muted-foreground hover:text-foreground" }}
            className="px-3 py-2.5 text-sm font-medium border-b-2 transition-colors"
          >
            {t.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
