import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Shield, Plus, Receipt } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RecommendButton } from "@/components/RecommendButton";
import logo from "@/assets/logo.jpeg";

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [canRecommend, setCanRecommend] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      setEmail(data.user?.email ?? null);
      if (data.user) {
        const [{ data: role }, { data: activeProjects }] = await Promise.all([
          supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", data.user.id)
            .eq("role", "admin")
            .maybeSingle(),
          supabase
            .from("projects")
            .select("id")
            .eq("owner_id", data.user.id)
            .eq("active", true)
            .limit(1),
        ]);
        setIsAdmin(!!role);
        setCanRecommend(!!activeProjects && activeProjects.length > 0);
      }
    });
  }, []);


  async function logout() {
    await supabase.auth.signOut();
    // I app/PWA ska utloggning gå till inloggningssidan; i webbversionen till landing page.
    navigate({ to: isStandalone() ? "/login" : "/", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card no-print">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-3">
          <Link to="/projekt" className="flex items-center">
            <img src={logo} alt="Byggliggaren" className="h-8 w-auto" />
          </Link>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link
              to="/projekt"
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              aria-label="Nytt projekt"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Nytt projekt</span>
            </Link>
            {canRecommend && <RecommendButton />}
            <Link
              to="/kvitton"
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              aria-label="Betalningshistorik"
            >
              <Receipt className="h-4 w-4" />
              <span className="hidden sm:inline">Kvitton</span>
            </Link>
            {isAdmin && (
              <Link to="/admin" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            {email && <span className="text-muted-foreground hidden md:inline truncate max-w-[180px]">{email}</span>}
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
