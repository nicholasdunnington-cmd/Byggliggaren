import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import logo from "@/assets/logo.webp";
import { CtaPill } from "@/components/CtaPill";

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
  return (
    <header className="border-b border-border bg-card">
      <div className={`mx-auto ${maxWidth} px-4 h-14 flex items-center justify-between gap-3`}>
        <Link to={logoTarget} className="flex items-center shrink-0">
          <img src={logo} alt="Byggliggaren" width={320} height={104} decoding="async" className="h-7 sm:h-8 w-auto" />
        </Link>
        <nav className="flex min-w-0 items-center gap-2 sm:gap-4 text-sm whitespace-nowrap">
          <Link to="/funktion" className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
            Funktion
          </Link>
          {!minimal && !isStandalone && (
            <>
              <Link to="/pris" className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
                Pris
              </Link>
              <Link to="/jamfor" className="hidden sm:inline text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
                Jämför
              </Link>
              {!hideBlog && (
                <Link to="/blogg" className="hidden xs:inline text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
                  Blogg
                </Link>
              )}
            </>
          )}
          <CtaPill to="/login" variant="ghost" size="sm" className="shrink-0 whitespace-nowrap">Logga in</CtaPill>

        </nav>
      </div>
    </header>
  );
}
