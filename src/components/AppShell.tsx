import { Link } from "@tanstack/react-router";
import { HardHat } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card no-print">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-3">
          <Link to="/projekt" className="flex items-center gap-2 text-foreground">
            <HardHat className="h-5 w-5 text-primary" strokeWidth={2} />
            <span className="font-semibold tracking-tight">Personalliggare</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
