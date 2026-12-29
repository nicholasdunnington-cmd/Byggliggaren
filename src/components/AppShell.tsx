import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { appBackTarget } from "@/lib/app-back";
import { readAppMode, useAppMode } from "@/lib/app-mode";
import { LogOut, Shield, Receipt, CalendarDays, Menu, UserRound, ChevronLeft, ThumbsUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useOfflineSync } from "@/lib/offline-sync";
import { RecommendButton } from "@/components/RecommendButton";
import { PaymentIssueBanner } from "@/components/PaymentIssueBanner";
import { ReviewPrompt } from "@/components/ReviewPrompt";
import { PriceHikeNotice } from "@/components/PriceHikeNotice";
import { StaleCheckinNotice } from "@/components/StaleCheckinNotice";
import { ComplianceNotice } from "@/components/ComplianceNotice";
import { UeCheckNotice } from "@/components/UeCheckNotice";
import { ContactReminder } from "@/components/ContactDetails";
import { NotificationBell } from "@/components/NotificationBell";
import { useNoticeAllowed } from "@/lib/use-notice-plan";
import { getOwnerReviewEligibility } from "@/lib/review-prompt.functions";
import logo from "@/assets/logo.webp";
import pizzaLogo from "@/assets/pizza-logo.webp";
import loggenIcon from "@/assets/personalloggen-icon.png.asset.json";
import { getSiteBrand, type SiteBrand } from "@/lib/site-brand";
import { RestaurantBrand } from "@/components/personalloggen/RestaurantBrand";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";


function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    readAppMode().installed
  );
}

export function AppShell({ children, staff = false, venueName }: { children: React.ReactNode; staff?: boolean; venueName?: string }) {
  const appMode = useAppMode();
  const [brand] = useState<SiteBrand>(() => getSiteBrand());
  const isPizza = brand === "pizza";
  const isLoggen = brand === "personalloggen";
  const navigate = useNavigate();
  const pathname = useLocation({ select: (l) => l.pathname });
  const compactProject = appMode.native && brand === "byggliggaren" && !!venueName && /\/projects\/[^/]+\/.+/.test(pathname);
  const newProjectPage = useLocation({ select: (l) => (l.search as Record<string, unknown>)["ny"] !== undefined });
  // Appen: tillbakalänk under sidhuvudet, ovanför innehållet, så att loggan aldrig knuffas (Nytt projekt har eget kryss).
  const back = !staff && appMode.native && !newProjectPage ? appBackTarget(pathname, brand) : null;
  const headerHidden = useHideOnScroll();
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const measure = () => setHeaderHeight(header.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  const [email, setEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [canRecommend, setCanRecommend] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [reviewEligible, setReviewEligible] = useState(false);
  const checkReview = useServerFn(getOwnerReviewEligibility);
  const reviewAllowed = useNoticeAllowed(userId, "review");
  useOfflineSync(userId);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      setEmail(data.user?.email ?? null);
      if (data.user) {
        setUserId(data.user.id);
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

  // Recensionsförfrågan: visas diskret när användaren varit inloggad 15 gånger
  // eller haft kontot i minst 25 dagar.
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
    // I app/PWA ska utloggning gå till inloggningssidan; i webbversionen till landing page.
    navigate({ to: isStandalone() ? "/login" : "/", replace: true });
  }

  return (
    <div data-construction-shell={brand === "byggliggaren" ? "true" : undefined} className={`${isPizza ? "theme-pizza " : isLoggen ? "theme-loggen " : ""}min-h-screen bg-background text-foreground`} style={{ "--app-header-offset": `${headerHidden ? 0 : headerHeight}px` } as React.CSSProperties}>
      <header ref={headerRef} data-app-icons={appMode.native && !isPizza ? brand : undefined} className={`sticky top-[var(--app-safe-top,0px)] z-40 no-print transition-transform duration-200 motion-reduce:transition-none ${headerHidden ? "-translate-y-full " : ""}${isLoggen ? "bg-loggen-banner text-loggen-banner-foreground" : "border-b border-border bg-card"}`}>
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-3">
          <Link to={staff ? "/mina-pass" : "/projekt"} className="flex min-w-0 flex-1 items-center">
            {isLoggen ? (
              <RestaurantBrand />
            ) : isPizza ? (
              <span className="flex items-center gap-2"><img src={pizzaLogo} alt="Pizzaregistret" className="h-9 w-9 rounded-full" /><span className="font-semibold text-xs sm:text-sm leading-tight text-primary">Personalliggaren för Pizzerior</span></span>
            ) : (
              <img src={logo} alt="Byggliggaren" className="construction-header-logo h-8 w-auto" />
            )}
          </Link>
          {isLoggen && <NotificationBell userId={userId} brand={brand} loginEmail={email} staff={staff} themeClass="theme-loggen" triggerClassName="restaurant-menu-trigger" />}
          {isLoggen && staff ? (
            <Button asChild variant="ghost" size="icon" className="restaurant-menu-trigger h-10 w-10 shrink-0"><Link to="/konto" aria-label="Mitt konto"><UserRound /></Link></Button>
          ) : isLoggen ? (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild><Button aria-label="Meny" variant="ghost" size="icon" className="restaurant-menu-trigger h-10 w-10 shrink-0"><Menu /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={12} collisionPadding={16} className="theme-loggen restaurant-nav-menu w-72 max-w-[calc(100vw-32px)] rounded-lg p-2">
                {!appMode.native && <DropdownMenuItem asChild><Link to="/projekt" className="restaurant-nav-item px-3 py-3 text-base">Verksamheter</Link></DropdownMenuItem>}
                <DropdownMenuItem asChild><Link to="/mina-pass" className="restaurant-nav-item px-3 py-3 text-base">Mina pass</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/konto" className="restaurant-nav-item px-3 py-3 text-base">Mitt konto</Link></DropdownMenuItem>
                {isAdmin && <DropdownMenuItem asChild><Link to="/admin" className="restaurant-nav-item px-3 py-3 text-base">Admin</Link></DropdownMenuItem>}
                {appMode.ready && !appMode.native && <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void logout()} className="px-3 py-3 text-base cursor-pointer">Logga ut</DropdownMenuItem>
                </>}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : <div className="ml-auto flex items-center gap-3 text-sm">
            {canRecommend && !isPizza && !isLoggen && appMode.ready && !appMode.native && <RecommendButton />}
            <NotificationBell userId={userId} brand={brand} loginEmail={email} staff={staff} themeClass={isPizza ? "theme-pizza" : ""} triggerClassName="-mx-1.5 text-muted-foreground hover:text-foreground" />
            {isLoggen && (
              <Link to="/mina-pass" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
                <CalendarDays className="h-4 w-4" />
                <span className="hidden sm:inline">Mina pass</span>
              </Link>
            )}
            {appMode.ready && !appMode.native && <Link
              to="/kvitton"
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              aria-label="Betalningshistorik"
            >
              <Receipt className="h-4 w-4" />
              <span className="hidden sm:inline">Kvitton</span>
            </Link>}
            {isAdmin && (
              <Link to="/admin" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            <Link to="/konto" className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground hover:text-foreground" aria-label="Mitt konto">
              <UserRound className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline truncate max-w-[180px]">{email ?? "Mitt konto"}</span>
            </Link>
            {/* I appen ligger Logga ut under Mitt konto, så att den inte trycks av misstag bredvid klockan. */}
            {!appMode.native && <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              aria-label="Logga ut"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logga ut</span>
            </button>}
          </div>}
          {appMode.native && !isPizza && !staff && <Link to="/tipsa" aria-label="Tipsa en vän" className={`app-recommend-trigger ${isLoggen ? "app-recommend-restaurant" : ""} flex size-11 shrink-0 items-center justify-center rounded-full`}><ThumbsUp size={25} strokeWidth={1.8} aria-hidden="true" /></Link>}
        </div>
      </header>
      <main data-construction-app={appMode.native && brand === "byggliggaren" ? "true" : undefined} className={`mx-auto max-w-5xl px-4 py-6${isLoggen && appMode.native && venueName ? " restaurant-app-main" : ""}${compactProject ? " construction-app-main" : ""}`}>
        {back && <div className={compactProject ? "construction-app-context" : isLoggen && venueName ? "restaurant-app-context" : "contents"}>{(back.to === "/projekt"
          ? <Link to="/projekt" className="app-back no-print -ml-1.5 -mt-3 mb-2 flex h-11 w-fit items-center gap-1 pr-3 text-sm font-medium text-primary"><ChevronLeft className="h-5 w-5" />{back.label}</Link>
          : <Link to={back.to} params={{ id: back.id }} className="app-back no-print -ml-1.5 -mt-3 mb-2 flex h-11 w-fit items-center gap-1 pr-3 text-sm font-medium text-primary"><ChevronLeft className="h-5 w-5" />{back.label}</Link>)}
          {(isLoggen || compactProject) && venueName && <span className="min-w-0 truncate text-xs text-muted-foreground" title={venueName}>· {venueName}</span>}
        </div>}
        {!staff && appMode.ready && !appMode.native && <PaymentIssueBanner />}
        {!staff && !isPizza && pathname !== "/konto" && <ContactReminder userId={userId} loginEmail={email} />}
        {children}
      </main>
      {!staff && <>
      <UeCheckNotice userId={userId} />
      <ReviewPrompt
        eligible={reviewEligible && reviewAllowed}
        localGate={false}
        optoutDays={0}
        noticeId="review"
        storageKey={`review-prompt:owner:${userId ?? "anon"}`}
        title={isLoggen ? "Nöjd med restaurangboken.se?" : isPizza ? "Nöjd med Pizzaregistret?" : "Nöjd med Byggliggaren?"}
        body="Ge oss gärna en recension på Google – det tar 30 sekunder och hjälper oss mycket."
      />
      {appMode.ready && !appMode.native && <PriceHikeNotice userId={userId} show={canRecommend} />}
      <StaleCheckinNotice userId={userId} />
      <ComplianceNotice userId={userId} />
      </>}

    </div>
  );
}
