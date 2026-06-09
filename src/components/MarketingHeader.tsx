import { Link } from "@tanstack/react-router";
import logo from "@/assets/logo.jpeg";
import { CtaPill } from "@/components/CtaPill";

export function MarketingHeader({ maxWidth = "max-w-6xl" }: { maxWidth?: string }) {
  return (
    <header className="border-b border-border bg-card">
      <div className={`mx-auto ${maxWidth} px-4 h-14 flex items-center justify-between`}>
        <Link to="/" className="flex items-center">
          <img src={logo} alt="Byggliggaren" className="h-8 w-auto" />
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link to="/funktion" className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
            Funktion
          </Link>
          <Link to="/jamfor" className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
            Jämför
          </Link>
          <Link to="/blogg" className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
            Blogg
          </Link>
          <CtaPill to="/login" variant="ghost" size="sm">Logga in</CtaPill>
        </nav>
      </div>
    </header>
  );
}
