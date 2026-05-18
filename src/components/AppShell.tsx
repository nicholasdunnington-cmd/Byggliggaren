import { Link, useNavigate } from "@tanstack/react-router";
import { HardHat, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card no-print">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-3">
          <Link to="/projekt" className="flex items-center gap-2 text-foreground">
            <HardHat className="h-5 w-5 text-primary" strokeWidth={2} />
            <span className="font-semibold tracking-tight">Personalliggare</span>
          </Link>
          <div className="ml-auto flex items-center gap-3 text-sm">
            {email && <span className="text-muted-foreground hidden sm:inline truncate max-w-[180px]">{email}</span>}
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              aria-label="Logga ut"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logga ut</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
