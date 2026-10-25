import { Link } from "@tanstack/react-router";
import { Mail, LogIn } from "lucide-react";
import { NavMenu } from "@/components/NavMenu";
import logo from "@/assets/pizza-logo.webp";

export function PizzaHeader() {
  return (
    <header className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between gap-4">
        <Link to="/" aria-label="Pizzaregistret – startsida" className="flex items-center gap-2.5 min-w-0">
          <img src={logo} alt="Pizzaregistret" width={64} height={64} className="h-14 w-14 md:h-16 md:w-16 shrink-0" />
          <span className="text-sm md:text-lg font-semibold leading-tight text-primary">Personalliggaren för Pizzerior</span>
        </Link>
        <nav className="flex items-center gap-3 md:gap-4 text-sm md:text-base">
          <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold">
            Logga in <LogIn className="h-4 w-4" />
          </Link>
          <NavMenu items={[{ to: "/funktion", label: "Funktion" }, { to: "/pris", label: "Pris" }, { to: "/blogg", label: "Blogg" }]} />
        </nav>
      </header>
  );
}

export function PizzaFooter() {
  return (
      <footer className="mx-auto max-w-5xl px-4 mt-12 pt-6 border-t border-border text-sm text-muted-foreground space-y-2">
        <p className="inline-flex items-center gap-2">
          <Mail className="h-4 w-4" /> Kontakt:{" "}
          <a href="mailto:info@pizzaregistret.se" className="underline text-foreground">info@pizzaregistret.se</a>
        </p>
        <p>
          Besök gärna även våra systersajter{" "}
          <a href="https://byggliggaren.com" className="underline text-foreground">Byggliggaren</a> för byggbranschen och{" "}
          <a href="https://restaurangboken.se" className="underline text-foreground">Restaurangboken</a> för caféer och restauranger.
        </p>
        <p>Valverick AB · 559573-1869 · Stockholm, Sverige</p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <Link to="/om-oss" className="underline text-foreground">Om oss</Link>
          <Link to="/gdpr" className="underline text-foreground">GDPR</Link>
          <Link to="/terms" className="underline text-foreground">Användarvillkor</Link>
        </p>
      </footer>
  );
}
