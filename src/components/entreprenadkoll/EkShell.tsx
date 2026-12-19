import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, LogOut, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { statusLabel } from "@/lib/ek-jobs";

/** Yellow plate with black mark and name: the same artwork as the app icon. */
export function EkLogo({ className = "" }: { className?: string }) {
  return <img src="/entreprenadkoll-logo.svg" alt="Entreprenadkoll.se" width={1100} height={200} className={`ek-logo ${className}`} />;
}

export function EkStatusChip({ status }: { status: string }) {
  return <span className="ek-chip" data-status={status}>{statusLabel(status)}</span>;
}

/** Signed-in frame: dark top bar with the logo and account menu, back link below it, one narrow column. */
export function EkShell({ children, back }: { children: ReactNode; back?: boolean }) {
  const navigate = useNavigate();
  async function signOut() {
    await supabase.auth.signOut();
    void navigate({ to: "/logga-in", replace: true });
  }
  return <div className="ha-theme ek-app min-h-screen bg-background text-foreground">
    <header className="ha-header sticky top-0 z-30">
      <div className="mx-auto flex min-h-16 max-w-2xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/jobb" aria-label="Entreprenadkoll – mina jobb" className="flex min-w-0 items-center"><EkLogo /></Link>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger aria-label="Konto" className="ha-menu-trigger flex size-11 shrink-0 items-center justify-center rounded-full"><User size={20} /></DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={10} className="ha-theme w-56 rounded-lg p-2">
            <DropdownMenuItem onSelect={() => { void signOut(); }} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base"><LogOut size={18} /> Logga ut</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-4">
      {back && <Link to="/jobb" className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground"><ChevronLeft size={18} /> Mina jobb</Link>}
      {children}
    </main>
  </div>;
}
