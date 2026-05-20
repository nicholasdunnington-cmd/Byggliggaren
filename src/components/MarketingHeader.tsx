import { Link } from "@tanstack/react-router";
import logo from "@/assets/logo.jpeg";

export function MarketingHeader({ maxWidth = "max-w-6xl" }: { maxWidth?: string }) {
  return (
    <header className="border-b border-border bg-card">
      <div className={`mx-auto ${maxWidth} px-4 h-14 flex items-center justify-between`}>
        <Link to="/" className="flex items-center">
          <img src={logo} alt="Byggliggaren" className="h-8 w-auto" />
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link to="/personalliggare" className="hidden sm:inline text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
            Personalliggare
          </Link>
          <Link to="/blogg" className="text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
            Blogg
          </Link>
          <Link to="/om-oss" className="hidden sm:inline text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground font-medium" }}>
            Om oss
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 bg-primary text-primary-foreground px-3 py-1.5 rounded-md font-medium hover:bg-primary/90"
          >
            Logga in
          </Link>
        </nav>
      </div>
    </header>
  );
}
