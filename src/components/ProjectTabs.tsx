import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { getSiteBrand } from "@/lib/site-brand";
import { useAppMode } from "@/lib/app-mode";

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
  // Restaurangboken: verksamhetens uppgifter ligger under Inställningar i stället för på översikten.
  { to: "/projects/$id/uppgifter", label: "Verksamhet", exact: false },
  { to: "/projects/$id/funktioner", label: "Funktioner", exact: false },
  { to: "/projects/$id/autologout", label: "Stämpelklocka", exact: false },
  { to: "/projects/$id/integrationer", label: "Integrationer", exact: false },
  { to: "/projects/$id/access", label: "Behörigheter", exact: false },
  { to: "/projects/$id/skyddsrond-installningar", label: "Roller & påminnelser", exact: false },
  { to: "/projects/$id/abonnemang", label: "Abonnemang", exact: false },
] as const;
const settingsPaths = ["/uppgifter", "/funktioner", "/autologout", "/integrationer", "/access", "/fortnox", "/bokio", "/spiris", "/abonnemang", "/skyddsrond-installningar"];

// Restaurangboken: stämplingar, timmar och kontrollbesök samlas under en flik.
const timeTabs = [
  { to: "/projects/$id/timmar", label: "Arbetade timmar" },
  { to: "/projects/$id/history", label: "Stämplingar" },
  { to: "/projects/$id/inspection", label: "Kontrollbesök" },
] as const;
const payrollTab = { to: "/projects/$id/loneunderlag", label: "Löneunderlag med OB" } as const;
const timePaths = ["/timmar", "/history", "/inspection", "/loneunderlag"];

const activeClass = "border-primary text-foreground";
const inactiveClass = "border-transparent text-muted-foreground hover:text-foreground";

export function ProjectTabs({ id, industry, scheduling = true, selfcheck = false, payroll = true, addonSettings = true }: { id: string; industry?: string | null; scheduling?: boolean; selfcheck?: boolean; /** Restaurangboken: löneunderlaget kan stängas av per verksamhet. */ payroll?: boolean; /** Appskalet utan tillägget: tilläggets inställningar visas inte. */ addonSettings?: boolean }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const nativeApp = useAppMode().native;
  const partnerActive = pathname.includes("/fortnox") || pathname.includes("/bokio") || pathname.includes("/spiris");
  // Arbetsmiljö & Dokument är en byggspecifik funktion (arbetsmiljöplan, F-skattebevis m.m.)
  const brand = getSiteBrand();
  const isPizza = brand === "pizza";
  const isLoggen = brand === "personalloggen";
  const inSettings = settingsPaths.some((p) => pathname.endsWith(p) || pathname.includes(p + "/"));
  const visibleSettings = settingsTabs.filter((t) => {
    if (t.to === "/projects/$id/integrationer") return !isPizza && !isLoggen;
    // Funktionsvalet finns bara i restaurangboken.se.
    if (t.to === "/projects/$id/funktioner" || t.to === "/projects/$id/uppgifter") return isLoggen;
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
  const inTime = isLoggen && timePaths.some((p) => pathname.endsWith(p));
  const visibleTabs: readonly { to: (typeof tabs)[number]["to"] | "/projects/$id/schema" | "/projects/$id/egenkontroll"; label: string; exact: boolean }[] = isLoggen
    ? [
        // Restaurangboken: fem flikar efter hur en restaurang arbetar. På plats visas på översikten.
        { to: "/projects/$id", label: "Översikt", exact: true },
        { to: "/projects/$id/schema", label: scheduling ? "Schema" : "Tidrapportering", exact: false },
        { to: "/projects/$id/team", label: "Personal", exact: false },
        { to: "/projects/$id/timmar", label: "Tid & liggare", exact: false },
        // Egenkontroll för livsmedel kan stängas av per verksamhetsställe.
        ...(selfcheck ? [{ to: "/projects/$id/egenkontroll", label: "Egenkontroll", exact: false } as const] : []),
      ]
    : tabs.filter((t) => t.to !== "/projects/$id/dokument" || ((industry ?? "bygg") === "bygg" && !isPizza));

  // Båda riktiga apparna använder endast blockmenyer, även på undersidorna.
  // Hela returblocket döljs, så inte heller underflikarna ligger kvar.
  if (!isPizza && nativeApp) return null;

  return (
    <>
    <nav aria-label="Projektmeny" className="sticky top-[calc(var(--app-header-offset,0px)_+_var(--app-safe-top,0px))] z-30 transition-[top] duration-200 motion-reduce:transition-none border-y border-border bg-muted no-print -mx-4 px-4 mb-6 overflow-x-auto">
      <div className="flex gap-1 min-w-max">
        {visibleTabs.map((t) => {
          const forceActive = (t.to === "/projects/$id/dokument" && (pathname.endsWith("/dagbok") || pathname.endsWith("/skyddsrond")))
            || (t.to === "/projects/$id/timmar" && inTime)
            || (isLoggen && t.to === "/projects/$id" && pathname.endsWith("/live"));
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
              {t.label}
            </Link>
          );
        })}
        <Link
          to={isLoggen ? "/projects/$id/uppgifter" : "/projects/$id/autologout"}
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
    {inTime && (
      <nav aria-label="Tid och personalliggare" className="no-print -mt-3 mb-6 overflow-x-auto">
        <div className="flex gap-1 min-w-max border-b border-border/60">
          {[...timeTabs, ...(payroll ? [payrollTab] : [])].map((t) => (
            <Link key={t.to} to={t.to} params={{ id }} activeProps={{ className: activeClass }} inactiveProps={{ className: inactiveClass }} className="border-b-2 px-3 py-2 text-xs font-medium transition-colors">{t.label}</Link>
          ))}
        </div>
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
                {isLoggen && t.to === "/projects/$id/autologout" ? "Utcheckning & plats" : t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    )}
    </>
  );
}
