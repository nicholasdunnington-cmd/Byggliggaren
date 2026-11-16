import { Link } from "@tanstack/react-router";
import { Mail, LogIn, BookOpen } from "lucide-react";
import { RESTAURANT_MANUAL_PATH } from "@/lib/restaurant-manual";
import { NavMenu } from "@/components/NavMenu";
import { RestaurantBrand } from "@/components/personalloggen/RestaurantBrand";

export function LoggenHeader() {
  return (
    <header className="bg-loggen-banner text-loggen-banner-foreground mb-6">
    <div className="mx-auto max-w-5xl px-4 min-h-16 py-3 flex items-center justify-between gap-3">
      <Link to="/" aria-label="restaurangboken.se – startsida" className="flex flex-1 items-center min-w-0">
        <RestaurantBrand />
      </Link>
      <nav className="flex shrink-0 items-center gap-2 md:gap-4 text-sm md:text-base">
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold">
          Logga in <LogIn className="h-4 w-4" />
        </Link>
        <NavMenu polished items={[{ to: "/funktion", label: "Funktion" }, { to: "/pris", label: "Pris" }, { to: "/blogg", label: "Blogg" }]} />
      </nav>
    </div>
    </header>
  );
}

export function LoggenFooter() {
  return (
    <footer className="mx-auto max-w-5xl px-4 mt-12 pt-6 border-t border-border text-sm text-muted-foreground space-y-2">
      <p className="inline-flex items-center gap-2">
        <Mail className="h-4 w-4" /> Kontakt:{" "}
        <a href="mailto:info@restaurangboken.se" className="underline text-foreground">info@restaurangboken.se</a>
      </p>
      <p>
        Besök gärna även våra systersajter{" "}
        <a href="https://byggliggaren.com" className="underline text-foreground">Byggliggaren</a> för byggbranschen och{" "}
        <a href="https://pizzaregistret.se" className="underline text-foreground">Pizzaregistret</a> för pizzerior.
      </p>
      <p>Valverick AB · 559573-1869 · Stockholm, Sverige</p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <Link to="/om-oss" className="underline text-foreground">Om oss</Link>
        <Link to="/gdpr" className="underline text-foreground">GDPR</Link>
        <Link to="/terms" className="underline text-foreground">Användarvillkor</Link>
        <Link to="/kontakt" className="underline text-foreground">Kontakt</Link>
        <a href={RESTAURANT_MANUAL_PATH} target="_blank" rel="noopener" className="inline-flex items-center gap-1 underline text-foreground">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Användarhandbok (PDF)
        </a>
        <a href="/sitemap.xml" className="underline text-foreground">Sitemap</a>
      </p>
      <nav aria-label="Restaurangbokens ämnessidor" className="flex flex-wrap gap-x-4 gap-y-2 pt-2">
        <Link to="/starta-restaurang" className="underline text-foreground">Starta restaurang – checklista</Link>
        <Link to="/personalliggare-restaurang" className="underline text-foreground">Personalliggare för restaurang</Link>
        <Link to="/stampelklocka-cafe" className="underline text-foreground">Stämpelklocka för café</Link>
        <Link to="/schemalaggning-restaurang" className="underline text-foreground">Schemaläggning</Link>
      </nav>
    </footer>
  );
}
