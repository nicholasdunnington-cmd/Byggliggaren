import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import logo from "@/assets/logo.webp";
import { CtaPill } from "@/components/CtaPill";
import { NavMenu, type NavItem } from "@/components/NavMenu";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";

export function MarketingHeader({
  maxWidth = "max-w-6xl",
  minimal = false,
}: {
  maxWidth?: string;
  minimal?: boolean;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hideBlog = pathname.startsWith("/personalliggare-for/");

  const [isStandalone, setIsStandalone] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(!!standalone);
  }, []);
  const logoTarget = isStandalone ? "/login" : "/";
  const hidden = useHideOnScroll();
  return (
    <header className={`sticky top-0 z-30 border-b border-border bg-card transition-[translate] duration-200 ${hidden ? "-translate-y-full" : ""}`}>
      <div className={`mx-auto ${maxWidth} px-4 h-14 flex items-center justify-between gap-3`}>
        <Link to={logoTarget} className="flex items-center shrink-0">
          <img src={logo} alt="Byggliggaren" width={320} height={104} decoding="async" className="h-7 sm:h-8 w-auto" />
        </Link>
        <nav className="flex min-w-0 items-center gap-2 sm:gap-3 text-sm whitespace-nowrap">
          <CtaPill to="/login" variant="ghost" size="sm" className="shrink-0 whitespace-nowrap">Logga in</CtaPill>
          <NavMenu
            items={[
              { to: "/funktion", label: "Funktion" },
              ...(!minimal && !isStandalone
                ? [
                    { to: "/pris", label: "Pris" } as NavItem,
                    { label: "Installera appen", install: true } as NavItem,
                    { to: "/behover-jag-personalliggare", label: "Behöver jag personalliggare?" } as NavItem,
                    ...(!hideBlog ? [{ to: "/blogg", label: "Blogg" } as NavItem] : []),
                  ]
                : []),
            ]}
          />
        </nav>
      </div>
    </header>
  );
}
