import { StoreBadges } from "@/components/StoreBadges";
import { RESTAURANGBOKEN_STORE_LINKS } from "@/lib/app-store-links";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mail, LogIn, BookOpen } from "lucide-react";
import { RESTAURANT_MANUAL_PATH } from "@/lib/restaurant-manual";
import { NavMenu, type NavItem } from "@/components/NavMenu";
import { RestaurantBrand } from "@/components/personalloggen/RestaurantBrand";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";

/** Appskalet döljer "Logga in", menyn och allt i sidfoten utom GDPR och villkor med CSS (.app-web-only).
 * Sparad app på hemskärmen: loggan går till inloggningen och säljlänkarna döljs. */
function useStandalone() {
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    setStandalone(
      !!window.matchMedia?.("(display-mode: standalone)").matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true,
    );
  }, []);
  return standalone;
}

export function LoggenHeader() {
  const standalone = useStandalone();
  const hidden = useHideOnScroll();
  const items: NavItem[] = standalone
    ? [{ to: "/funktion", label: "Funktion" }]
    : [
        { to: "/funktion", label: "Funktion" },
        { to: "/pris", label: "Pris" },
        { to: "/blogg", label: "Blogg" },
      ];
  return (
    <header className={`sticky top-0 z-30 bg-loggen-banner text-loggen-banner-foreground mb-6 transition-[translate] duration-200 ${hidden ? "-translate-y-full" : ""}`}>
    <div className="mx-auto max-w-5xl px-4 min-h-16 py-3 flex items-center justify-between gap-3">
      <Link to={standalone ? "/login" : "/"} aria-label="restaurangboken.se – startsida" className="flex flex-1 items-center min-w-0">
        <RestaurantBrand />
      </Link>
      <nav className="app-web-only flex shrink-0 items-center gap-2 md:gap-4 text-sm md:text-base">
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold">
          Logga in <LogIn className="h-4 w-4" />
        </Link>
        <NavMenu polished items={items} />
      </nav>
    </div>
    </header>
  );
}

export function LoggenFooter() {
  return (
    <footer className="mx-auto max-w-5xl px-4 mt-12 pt-6 border-t border-border text-sm text-muted-foreground space-y-2">
      <p className="app-web-only text-foreground">
        <span className="italic">Restaurangboken – i webbläsaren eller som app</span>
        <span className="block text-xs text-muted-foreground">
          Appen finns i App Store och ingår i priset ·{" "}
          <Link to="/personalliggare-app-restaurang" className="underline">Så fungerar appen</Link>
        </span>
      </p>
      <div className="app-web-only">
        <StoreBadges links={RESTAURANGBOKEN_STORE_LINKS} showGooglePlay={false} />
      </div>
      <p className="app-web-only inline-flex items-center gap-2">
        <Mail className="h-4 w-4" /> Kontakt:{" "}
        <a href="mailto:info@restaurangboken.se" className="underline text-foreground">info@restaurangboken.se</a>
      </p>
      <p className="app-web-only">
        Besök gärna även våra systersajter{" "}
        <a href="https://byggliggaren.com" className="underline text-foreground">Byggliggaren</a> för byggbranschen och{" "}
        <a href="https://pizzaregistret.se" className="underline text-foreground">Pizzaregistret</a> för pizzerior.
      </p>
      <p className="app-web-only">Valverick AB · 559573-1869 · Stockholm, Sverige</p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <Link to="/om-oss" className="app-web-only underline text-foreground">Om oss</Link>
        <Link to="/gdpr" className="underline text-foreground">GDPR</Link>
        <Link to="/terms" className="underline text-foreground">Användarvillkor</Link>
        <Link to="/kontakt" className="app-web-only underline text-foreground">Kontakt</Link>
        <a href={RESTAURANT_MANUAL_PATH} target="_blank" rel="noopener" className="app-web-only inline-flex items-center gap-1 underline text-foreground">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Användarhandbok (PDF)
        </a>
        <a href="/sitemap.xml" className="app-web-only underline text-foreground">Sitemap</a>
      </p>
      <nav aria-label="Restaurangbokens ämnessidor" className="app-web-only flex flex-wrap gap-x-4 gap-y-2 pt-2">
        <Link to="/starta-restaurang" className="underline text-foreground">Starta restaurang – checklista</Link>
        <Link to="/personalliggare-restaurang" className="underline text-foreground">Personalliggare för restaurang</Link>
        <Link to="/stampelklocka-restaurang" className="underline text-foreground">Stämpelklocka för restaurang</Link>
        <Link to="/tidrapportering-restaurang" className="underline text-foreground">Tidrapportering för restaurang</Link>
        <Link to="/personalplanering-restaurang" className="underline text-foreground">Personalplanering för restaurang</Link>
        <Link to="/schemalaggning-restaurang" className="underline text-foreground">Schemaläggning för restaurang</Link>
        <Link to="/egenkontroll-restaurang" className="underline text-foreground">Egenkontroll för restaurang</Link>
        <Link to="/ob-restaurang" className="underline text-foreground">OB i restaurang</Link>
        <Link to="/schemamall-restaurang" className="underline text-foreground">Schemamall (Excel)</Link>
        <Link to="/personalliggare-app-restaurang" className="underline text-foreground">Appen</Link>
      </nav>
    </footer>
  );
}
