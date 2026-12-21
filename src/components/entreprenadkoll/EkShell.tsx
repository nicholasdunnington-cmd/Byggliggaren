import type { ReactNode } from "react";
import { Link, useNavigate, useRouterState, useSearch } from "@tanstack/react-router";
import { ChevronLeft, ClipboardList, CreditCard, LogOut, Plus, ShieldCheck, Trash2, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { EkAccountNotice } from "./EkAccount";
import { supabase } from "@/integrations/supabase/client";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { jobMatchesTab, statusLabel } from "@/lib/ek-jobs";
import { EK_CONTACT_EMAIL } from "@/lib/entreprenadkoll-pages";
import { useAppMode } from "@/lib/app-mode";
import { useEkAccess } from "./EkAccount";
import { ekJobsQuery } from "./ek-jobs-query";

/** Yellow plate with black mark and name: the same artwork as the app icon. */
export function EkLogo({ className = "" }: { className?: string }) {
  return <img src="/entreprenadkoll-logo.svg" alt="Entreprenadkoll.se" width={1100} height={200} className={`ek-logo ${className}`} />;
}

export function EkStatusChip({ status }: { status: string }) {
  return <span className="ek-chip" data-status={status}>{statusLabel(status)}</span>;
}

/** Discreet web footer with terms, privacy policy and contact email. */
export function EkWebFooter({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  return <footer className={`mx-auto w-full max-w-2xl border-t px-4 py-5 text-xs ${dark ? "border-landing-hero-foreground/15 text-landing-hero-muted" : "border-border/60 text-muted-foreground"} ${className}`}>
    <nav aria-label="Villkor och kontakt" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
      <Link to="/terms" search={{ site: "entreprenadkoll" }} className="underline-offset-4 hover:underline">Användarvillkor</Link>
      <Link to="/gdpr" search={{ site: "entreprenadkoll" }} className="underline-offset-4 hover:underline">Integritetspolicy</Link>
      <a href={`mailto:${EK_CONTACT_EMAIL}`} className="underline-offset-4 hover:underline">{EK_CONTACT_EMAIL}</a>
    </nav>
  </footer>;
}

/** Account menu shared by the web header and the app's bottom menu: subscription, superadmin for admins, sign out. */
function EkAccountMenu({ children, side }: { children: ReactNode; side: "top" | "bottom" }) {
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
  return <DropdownMenu modal={false}>
    {children}
    <DropdownMenuContent side={side} align="end" sideOffset={side === "top" ? 16 : 10} className="ha-theme w-56 rounded-lg p-2">
      <DropdownMenuItem asChild className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base"><Link to="/jobb/abonnemang"><CreditCard size={18} /> Abonnemang</Link></DropdownMenuItem>
      <DropdownMenuItem asChild className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base"><Link to="/gdpr" search={{ site: "entreprenadkoll" }}>Integritetspolicy</Link></DropdownMenuItem>
      <DropdownMenuItem asChild className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base"><Link to="/terms" search={{ site: "entreprenadkoll" }}>Användarvillkor</Link></DropdownMenuItem>
      {isAdmin && <DropdownMenuItem asChild className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base"><Link to="/admin/entreprenadkoll"><ShieldCheck size={18} /> Superadmin</Link></DropdownMenuItem>}
      <DropdownMenuItem asChild className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base text-destructive focus:text-destructive"><Link to="/jobb/abonnemang" hash="radera-konto"><Trash2 size={18} /> Ta bort konto</Link></DropdownMenuItem>
      <DropdownMenuItem onSelect={() => { void signOut(); }} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-base"><LogOut size={18} /> Logga ut</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>;
}

/** Signed-in frame: dark top bar with the logo, back link below it, one narrow column. In the app the account sits in the bottom menu. */
export function EkShell({ children, back, hideAccountNotice, hideBottomNav }: { children: ReactNode; back?: boolean; hideAccountNotice?: boolean; hideBottomNav?: boolean }) {
  const app = useAppMode();
  const bottomNav = app.native && !hideBottomNav;
  return <div className="ha-theme ek-app flex min-h-screen flex-col bg-background text-foreground">
    <header className="ha-header sticky top-0 z-30">
      <div className="mx-auto flex min-h-16 max-w-2xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/jobb" aria-label="Entreprenadkoll – mina jobb" className="flex min-w-0 items-center"><EkLogo /></Link>
        {!bottomNav && <EkAccountMenu side="bottom"><DropdownMenuTrigger aria-label="Konto" className="ha-menu-trigger flex size-11 shrink-0 items-center justify-center rounded-full"><User size={20} /></DropdownMenuTrigger></EkAccountMenu>}
      </div>
    </header>
    <main className={`mx-auto w-full max-w-2xl flex-1 px-4 pt-4 ${bottomNav ? "ek-with-bottom-nav pb-24" : "pb-12"}`}>
      {back && <Link to="/jobb" className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground"><ChevronLeft size={18} /> Mina jobb</Link>}
      {!hideAccountNotice && <EkAccountNotice quiet={back === true} />}
      {children}
    </main>
    {!app.native && <EkWebFooter />}
    {bottomNav && <EkBottomNav />}
  </div>;
}

/** Three choices with the new job in the middle: the job list, a new job, the account. */
function EkBottomNav() {
  const search = useSearch({ strict: false });
  const pathname = useRouterState({ select: state => state.location.pathname });
  const { data: jobs } = useQuery(ekJobsQuery);
  const access = useEkAccess();
  const waiting = jobs?.filter(job => jobMatchesTab(job, "waiting")).length;
  const atList = pathname === "/jobb" || pathname === "/jobb/";
  const creating = search.new === true;
  return <nav className="ek-bottom-nav" aria-label="Meny">
    <Link to="/jobb" className="ek-nav-item" aria-current={atList && !creating ? "page" : undefined}>
      <span className="ek-nav-icon"><ClipboardList size={22} />{waiting != null && waiting > 0 && <span className="ek-nav-badge" aria-label={`${waiting} väntar på kundens svar`}>{waiting > 99 ? "99+" : waiting}</span>}</span><span>Mina jobb</span>
    </Link>
    {access?.state === "ended" ? <button className="ek-nav-item ek-nav-new" disabled><span className="ek-nav-plus"><Plus size={24} /></span><span>Nytt jobb</span></button> :
      <Link to="/jobb" search={{ new: true }} className="ek-nav-item ek-nav-new" aria-current={atList && creating ? "page" : undefined}><span className="ek-nav-plus"><Plus size={24} /></span><span>Nytt jobb</span></Link>}
    <EkAccountMenu side="top"><DropdownMenuTrigger className="ek-nav-item"><User size={22} /><span>Konto</span></DropdownMenuTrigger></EkAccountMenu>
  </nav>;
}
