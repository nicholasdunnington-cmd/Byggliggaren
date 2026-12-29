import { createFileRoute, Outlet, Link, redirect, useNavigate, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { ReviewPrompt } from "@/components/ReviewPrompt";
import { getOwnerReviewEligibility } from "@/lib/review-prompt.functions";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { Button } from "@/components/ui/button";
import { Menu, LogOut, LayoutDashboard, CreditCard, BarChart3, Bell, ShieldCheck, Store, CalendarClock } from "lucide-react";
import { ADMIN_LEADS_PATH, ADMIN_SECTIONS, ADMIN_SITES, adminSectionFor, leadListsForSite, leadSiteForPath, type AdminSection, type AdminSite } from "@/lib/admin-nav";

const SECTION_ICONS: Record<string, React.ReactNode> = {
  besokare: <BarChart3 className="h-4 w-4" />,
  kunder: <LayoutDashboard className="h-4 w-4" />,
  ekonomi: <CreditCard className="h-4 w-4" />,
  utskick: <CalendarClock className="h-4 w-4" />,
  leads: <Store className="h-4 w-4" />,
  notiser: <Bell className="h-4 w-4" />,
  drift: <ShieldCheck className="h-4 w-4" />,
};

export const Route = createFileRoute("/admin")({
  // Sessionen finns bara i webbläsaren; kontrollen på servern skickade alltid via inloggningssidan.
  ssr: false,
  head: () => ({ meta: [{ title: "Superadmin – Valverick" }, { name: "robots", content: "noindex" }] }),
  beforeLoad: async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) throw redirect({ to: "/login" });
    const { data: role } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", sessionData.session.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!role) throw redirect({ to: "/projekt" });
  },
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();
  const pathname = useLocation({ select: (location) => location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [reviewEligible, setReviewEligible] = useState(false);
  const checkReview = useServerFn(getOwnerReviewEligibility);
  const headerHidden = useHideOnScroll();
  const section = adminSectionFor(pathname);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
      setUserId(data.user?.id ?? null);
    });
  }, []);
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    checkReview({})
      .then((res) => { if (!cancelled) setReviewEligible(!!res?.eligible); })
      .catch(() => { /* tyst */ });
    return () => { cancelled = true; };
  }, [userId, checkReview]);
  async function logout() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className={`sticky top-0 z-40 border-b border-border bg-card transition-transform duration-200 motion-reduce:transition-none ${headerHidden && !menuOpen ? "-translate-y-full" : ""}`}>
        <div className="mx-auto max-w-6xl px-3 py-3 flex flex-wrap items-center gap-x-1 gap-y-2 sm:gap-x-3 sm:px-4">
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/admin" className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-primary border border-primary/30 rounded px-1.5 py-0.5">Admin</span>
            </Link>
            <Link
              to="/projekt"
              className="whitespace-nowrap text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-muted-foreground border border-border rounded px-1.5 py-0.5 hover:text-foreground hover:border-primary/40"
            >
              Vanlig användare
            </Link>
          </div>
          <nav id="superadmin-menu" aria-label="Superadmin" className={`${menuOpen ? "grid" : "hidden"} order-3 w-full grid-cols-2 gap-1 border-t border-border pt-2 text-xs sm:flex sm:flex-wrap sm:text-sm`}>
            {ADMIN_SECTIONS.map((s) => (
              <NavItem key={s.id} to={s.pages[0]?.path ?? "/admin"} active={section?.id === s.id} icon={SECTION_ICONS[s.id]}>{s.label}</NavItem>
            ))}
          </nav>
          <div className="order-2 ml-auto flex shrink-0 items-center gap-1 text-sm sm:gap-3">
            <Button variant="outline" size="sm" className="px-2 sm:hidden" aria-expanded={menuOpen} aria-controls="superadmin-menu" onClick={() => setMenuOpen((open) => !open)}>
              <Menu className="h-4 w-4" />
              Meny
            </Button>
            {email && <span className="text-muted-foreground hidden sm:inline truncate max-w-[200px]">{email}</span>}
            <Button variant="ghost" size="sm" onClick={logout} className="w-7 px-0 sm:w-auto sm:px-3 text-muted-foreground hover:text-foreground" aria-label="Logga ut">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logga ut</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {section && section.pages.length > 1 && <SectionNav section={section} pathname={pathname} />}
        <Outlet />
      </main>
      <ReviewPrompt
        eligible={reviewEligible}
        noticeId="review"
        storageKey={`review-prompt:owner:${userId ?? "anon"}`}
        title="Nöjd med Byggliggaren?"
        body="Ge oss gärna en recension på Google – det tar 30 sekunder och hjälper oss mycket."
      />
    </div>
  );
}

function NavItem({ to, icon, active, children }: { to: string; icon: React.ReactNode; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-9 min-w-0 items-center gap-1.5 px-2 py-1.5 rounded-md hover:text-foreground hover:bg-surface [&_svg]:shrink-0 sm:inline-flex ${active ? "bg-surface font-medium text-foreground" : "text-muted-foreground"}`}
    >
      {icon}
      {children}
    </Link>
  );
}

const subLink = (active: boolean) => `inline-flex min-h-9 items-center whitespace-nowrap rounded-md border px-3 text-sm ${active ? "border-foreground bg-foreground text-background" : "border-border bg-card text-muted-foreground hover:text-foreground"}`;

/** Undersidor inom en menydel; för Leads även sajtfilter så att nio listor blir ett kort val. */
function SectionNav({ section, pathname }: { section: AdminSection; pathname: string }) {
  const current = pathname.replace(/\/+$/, "");
  const isLeads = section.id === "leads";
  const [site, setSite] = useState<AdminSite | "alla">(() => leadSiteForPath(pathname));
  // Filtret följer den lista man öppnar, även när man kommer från översikten.
  useEffect(() => { setSite(leadSiteForPath(pathname)); }, [pathname]);
  const pages = isLeads
    ? [{ path: ADMIN_LEADS_PATH, label: "Översikt" }, ...leadListsForSite(site).map(({ path, label }) => ({ path, label }))]
    : section.pages;
  // Översikten listar redan alla listor per sajt; där behövs ingen andra rad med samma val.
  if (isLeads && current === ADMIN_LEADS_PATH) return null;
  return (
    <div className="mb-5 space-y-2">
      {isLeads && (
        <div role="group" aria-label="Sajt" className="flex flex-wrap gap-1.5">
          {[{ id: "alla" as const, label: "Alla" }, ...ADMIN_SITES].map((s) => (
            <button key={s.id} type="button" aria-pressed={site === s.id} onClick={() => setSite(s.id)}
              className={`min-h-9 rounded-full px-3 text-xs font-medium ${site === s.id ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground hover:text-foreground"}`}>
              {s.label}
            </button>
          ))}
        </div>
      )}
      <nav aria-label={section.label} className="flex flex-wrap gap-1.5">
        {pages.map((page) => (
          <Link key={page.path} to={page.path} aria-current={current === page.path ? "page" : undefined} className={subLink(current === page.path)}>
            {page.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
