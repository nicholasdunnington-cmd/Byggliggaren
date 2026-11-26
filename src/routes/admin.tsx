import { createFileRoute, Outlet, Link, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { ReviewPrompt } from "@/components/ReviewPrompt";
import { getOwnerReviewEligibility } from "@/lib/review-prompt.functions";
import logo from "@/assets/logo.webp";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { LogOut, LayoutDashboard, CreditCard, BarChart3, AlertTriangle, Megaphone, Mail, Send, Calculator, Filter, Search, Bell, ShieldCheck, Store, Menu, X } from "lucide-react";

export const Route = createFileRoute("/admin")({
  // Sessionen finns bara i webbläsaren; kontrollen på servern skickade alltid via inloggningssidan.
  ssr: false,
  head: () => ({ meta: [{ title: "Admin – Byggliggaren" }, { name: "robots", content: "noindex" }] }),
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
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [reviewEligible, setReviewEligible] = useState(false);
  const checkReview = useServerFn(getOwnerReviewEligibility);
  const [menuOpen, setMenuOpen] = useState(false);
  const headerHidden = useHideOnScroll();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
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
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap">
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/admin" className="flex items-center gap-2">
              <img src={logo} alt="Byggliggaren" className="h-8 w-auto" />
              <span className="text-xs font-semibold uppercase tracking-wider text-primary border border-primary/30 rounded px-1.5 py-0.5">Admin</span>
            </Link>
            <Link
              to="/projekt"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border border-border rounded px-1.5 py-0.5 hover:text-foreground hover:border-primary/40"
            >
              Vanlig användare
            </Link>
          </div>
          <nav className={`${menuOpen ? "flex" : "hidden"} order-3 w-full max-h-[70vh] flex-col gap-1 overflow-y-auto text-sm sm:order-2 sm:flex sm:w-auto sm:max-h-none sm:flex-row sm:items-center sm:overflow-visible sm:ml-4`}>
            <NavItem to="/admin" icon={<LayoutDashboard className="h-4 w-4" />}>Projekt</NavItem>
            <NavItem to="/admin/business" icon={<BarChart3 className="h-4 w-4" />}>Analytics</NavItem>
            <NavItem to="/admin/betalningar" icon={<CreditCard className="h-4 w-4" />}>Betalningar</NavItem>
            <NavItem to="/admin/analytics" icon={<BarChart3 className="h-4 w-4" />}>Besökare</NavItem>
            <NavItem to="/admin/konvertering" icon={<Filter className="h-4 w-4" />}>Konvertering</NavItem>
            <NavItem to="/admin/seo" icon={<Search className="h-4 w-4" />}>SEO &amp; AI-sök</NavItem>
            <NavItem to="/admin/varumarken" icon={<ShieldCheck className="h-4 w-4" />}>Varumärkesrisk</NavItem>
            <NavItem to="/admin/marknadsforing" icon={<Megaphone className="h-4 w-4" />}>Marknadsföring</NavItem>
            <NavItem to="/admin/uppfoljning" icon={<Search className="h-4 w-4" />}>Leadsök &amp; uppföljning</NavItem>
            <NavItem to="/admin/leads" icon={<Store className="h-4 w-4" />}>Restaurangleads</NavItem>
            <NavItem to="/admin/nya-restauranger" icon={<Store className="h-4 w-4" />}>Nya restauranger (SCB)</NavItem>
            <NavItem to="/admin/nya-verkstader" icon={<Store className="h-4 w-4" />}>Nya verkstäder (SCB)</NavItem>
            <NavItem to="/admin/projektledare" icon={<Store className="h-4 w-4" />}>KA &amp; projektledare</NavItem>
            <NavItem to="/admin/entreprenorer" icon={<Store className="h-4 w-4" />}>Tak, fasad &amp; mark</NavItem>
            <NavItem to="/admin/redovisningsbyraer" icon={<Store className="h-4 w-4" />}>Redovisningsbyråer</NavItem>
            <NavItem to="/admin/bygglov" icon={<Store className="h-4 w-4" />}>Bygglov</NavItem>
            <NavItem to="/admin/upphandlingar" icon={<Store className="h-4 w-4" />}>Tilldelade upphandlingar</NavItem>
            <NavItem to="/admin/bokforing" icon={<Calculator className="h-4 w-4" />}>Bokföring</NavItem>
            <NavItem to="/admin/notiser" icon={<Bell className="h-4 w-4" />}>Popuper &amp; notiser</NavItem>
            <NavItem to="/admin/errors" icon={<AlertTriangle className="h-4 w-4" />}>Felloggar</NavItem>
            <NavItem to="/admin/email-templates" icon={<Mail className="h-4 w-4" />}>Mailmallar</NavItem>
            <NavItem to="/admin/emails" icon={<Send className="h-4 w-4" />}>Mailaktivitet</NavItem>
          </nav>
          <div className="order-2 ml-auto flex items-center gap-3 text-sm sm:order-3">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-foreground sm:hidden"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              Meny
            </button>
            {email && <span className="text-muted-foreground hidden sm:inline truncate max-w-[200px]">{email}</span>}
            <button onClick={logout} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground" aria-label="Logga ut">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logga ut</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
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

function NavItem({ to, icon, children }: { to: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: true }}
      activeProps={{ className: "bg-surface text-foreground" }}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface sm:inline-flex"
    >
      {icon}
      {children}
    </Link>
  );
}
