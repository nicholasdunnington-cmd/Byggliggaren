import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, CreditCard, LogOut, ShieldCheck, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { EkAccountNotice } from "./EkAccount";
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
export function EkShell({ children, back, hideAccountNotice }: { children: ReactNode; back?: boolean; hideAccountNotice?: boolean }) {
  const navigate = useNavigate();
  // Samma superadmin som övriga sajter: länken visas bara för den som har rollen, och sidan kontrollerar den igen.
  const { data: isAdmin } = useQuery({
    queryKey: ["ek-is-admin"],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return false;
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", session.session.user.id).eq("role", "admin").maybeSingle();
      return Boolean(data);
    },
  });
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
            <DropdownMenuItem asChild className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base"><Link to="/jobb/abonnemang"><CreditCard size={18} /> Abonnemang</Link></DropdownMenuItem>
            {isAdmin && <DropdownMenuItem asChild className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base"><Link to="/admin/entreprenadkoll"><ShieldCheck size={18} /> Superadmin</Link></DropdownMenuItem>}
            <DropdownMenuItem onSelect={() => { void signOut(); }} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base"><LogOut size={18} /> Logga ut</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-4">
      {back && <Link to="/jobb" className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground"><ChevronLeft size={18} /> Mina jobb</Link>}
      {!hideAccountNotice && <EkAccountNotice />}
      {children}
    </main>
  </div>;
}
