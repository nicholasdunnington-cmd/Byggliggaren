import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { getSiteBrand } from "@/lib/site-brand";

const tabs = [
  { to: "/projects/$id", label: "Översikt", exact: true },
  { to: "/projects/$id/team", label: "Personer & företag", exact: false },
  { to: "/projects/$id/live", label: "På plats", exact: false },
  { to: "/projects/$id/history", label: "Historik", exact: false },
  { to: "/projects/$id/timmar", label: "Arbetade timmar", exact: false },
  { to: "/projects/$id/inspection", label: "Inspektion", exact: false },
  // Tillägget ligger direkt till vänster om Inställningar så att det syns i huvudmenyn.
  { to: "/projects/$id/dokument", label: "Arbetsmiljö & Entreprenaddagbok", exact: false },
] as const;

// Sällan använda inställningar samlas under en flik; alla adresser finns kvar.
const settingsTabs = [
  { to: "/projects/$id/funktioner", label: "Funktioner", exact: false },
  { to: "/projects/$id/autologout", label: "Stämpelklocka", exact: false },
  { to: "/projects/$id/integrationer", label: "Integrationer", exact: false },
  { to: "/projects/$id/access", label: "Behörigheter", exact: false },
  { to: "/projects/$id/skyddsrond-installningar", label: "Skyddsrond", exact: false },
  { to: "/projects/$id/abonnemang", label: "Abonnemang", exact: false },
] as const;
const settingsPaths = ["/funktioner", "/autologout", "/integrationer", "/access", "/fortnox", "/bokio", "/spiris", "/abonnemang", "/skyddsrond-installningar"];

const activeClass = "border-primary text-foreground";
const inactiveClass = "border-transparent text-muted-foreground hover:text-foreground";

export function ProjectTabs({ id, industry, scheduling = true, selfcheck = false, addonSettings = true }: { id: string; industry?: string | null; scheduling?: boolean; selfcheck?: boolean; /** Appskalet utan tillägget: tilläggets inställningar visas inte. */ addonSettings?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const partnerActive = pathname.includes("/fortnox") || pathname.includes("/bokio") || pathname.includes("/spiris");
  // Arbetsmiljö & Dokument är en byggspecifik funktion (arbetsmiljöplan, F-skattebevis m.m.)
  const brand = getSiteBrand();
  const isPizza = brand === "pizza";
  const isLoggen = brand === "personalloggen";
  const inSettings = settingsPaths.some((p) => pathname.endsWith(p) || pathname.includes(p + "/"));
  const visibleSettings = settingsTabs.filter((t) => {
    if (t.to === "/projects/$id/integrationer") return !isPizza && !isLoggen;
    // Funktionsvalet finns bara i restaurangboken.se.
    if (t.to === "/projects/$id/funktioner") return isLoggen;
    // Skyddsronden ingår i byggtillägget och finns bara för byggprojekt på Byggliggaren.
    if (t.to === "/projects/$id/skyddsrond-installningar") return addonSettings && !isPizza && !isLoggen && (industry ?? "bygg") === "bygg";
    return true;
  });
  // Dagbok och skyddsrond hämtas i förväg, så att de går att öppna även när täckningen försvinner efter att projektet öppnats.
  const router = useRouter();
  const addonPages = (industry ?? "bygg") === "bygg" && !isPizza && !isLoggen;
  useEffect(() => {
    if (!addonPages) return;
    void router.preloadRoute({ to: "/projects/$id/dagbok", params: { id } }).catch(() => {});
    void router.preloadRoute({ to: "/projects/$id/skyddsrond", params: { id } }).catch(() => {});
  }, [addonPages, id, router]);
  const visibleTabs = [
    // Schemaläggning finns bara i restaurangboken.se.
    ...(isLoggen ? [{ to: "/projects/$id/schema", label: scheduling ? "Schema" : "Tidrapportering", exact: false } as const] : []),
    ...tabs.filter((t) => t.to !== "/projects/$id/dokument" || ((industry ?? "bygg") === "bygg" && !isPizza && !isLoggen)),
    // Egenkontroll för livsmedel finns bara i restaurangboken.se och kan stängas av per verksamhetsställe.
    ...(isLoggen && selfcheck ? [{ to: "/projects/$id/egenkontroll", label: "Egenkontroll", exact: false } as const] : []),
  ];

  return (
    <>
    <nav aria-label="Projektmeny" className="sticky top-[calc(var(--app-header-offset,0px)_+_var(--app-safe-top,0px))] z-30 transition-[top] duration-200 motion-reduce:transition-none border-y border-border bg-muted no-print -mx-4 px-4 mb-6 overflow-x-auto">
      <div className="flex gap-1 min-w-max">
        {visibleTabs.map((t) => {
          const forceActive = t.to === "/projects/$id/dokument" && (pathname.endsWith("/dagbok") || pathname.endsWith("/skyddsrond"));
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
        <Link
          to={isLoggen ? "/projects/$id/funktioner" : "/projects/$id/autologout"}
          params={{ id }}
          className={`px-3 py-2.5 text-sm font-medium border-b-2 transition-colors ${inSettings ? activeClass : inactiveClass}`}
        >
          Inställningar
        </Link>
      </div>
    </nav>
    {visibleTabs.some(t => t.to === "/projects/$id/dokument") && (pathname.endsWith("/dokument") || pathname.endsWith("/dagbok") || pathname.endsWith("/skyddsrond")) && (
      <nav aria-label="Tillägg" className="no-print -mt-3 mb-6 flex gap-4 overflow-x-auto whitespace-nowrap border-b border-border">
        <Link to="/projects/$id/dokument" params={{ id }} activeProps={{ className: activeClass }} inactiveProps={{ className: inactiveClass }} className="border-b-2 py-2 text-sm">Arbetsmiljö & dokument</Link>
        <Link to="/projects/$id/dagbok" params={{ id }} activeProps={{ className: activeClass }} inactiveProps={{ className: inactiveClass }} className="border-b-2 py-2 text-sm">Entreprenaddagbok</Link>
        <Link to="/projects/$id/skyddsrond" params={{ id }} activeProps={{ className: activeClass }} inactiveProps={{ className: inactiveClass }} className="border-b-2 py-2 text-sm">Skyddsrond</Link>
      </nav>
    )}
    {inSettings && (
      <nav aria-label="Inställningar" className="no-print -mt-3 mb-6 overflow-x-auto">
        <div className="flex gap-1 min-w-max border-b border-border/60">
          {visibleSettings.map((t) => {
            const forceActive = t.to === "/projects/$id/integrationer" && partnerActive;
            return (
              <Link
                key={t.to}
                to={t.to}
                params={{ id }}
                activeProps={{ className: activeClass }}
                inactiveProps={{ className: forceActive ? activeClass : inactiveClass }}
                className="border-b-2 px-3 py-2 text-xs font-medium transition-colors"
              >
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    )}
    </>
  );
}
