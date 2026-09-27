import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { X, Tag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent } from "@/lib/tracker";
import { getPublicNoticeSettings } from "@/lib/notices.functions";

const STORAGE_KEY = "coupon-notice:testa20:dismissed";
const PAGEVIEW_KEY = "coupon-notice:pageviews";

// Räkna unika sidvisningar (session) – kupongen visas först från tredje sidan.
function countPageview(): number {
  try {
    const seen: string[] = JSON.parse(sessionStorage.getItem(PAGEVIEW_KEY) ?? "[]");
    const path = window.location.pathname;
    if (!seen.includes(path)) {
      seen.push(path);
      sessionStorage.setItem(PAGEVIEW_KEY, JSON.stringify(seen.slice(-50)));
    }
    return seen.length;
  } catch {
    return 0;
  }
}

// Notisen visas bara på öppna marknadssidor – aldrig på landningssidan,
// inloggningsflödet, incheckning eller inloggade vyer.
const HIDDEN_PREFIXES = [
  "/login",
  "/projekt",
  "/projects",
  "/admin",
  "/checkin",
  "/skv",
  "/kvitton",
  "/api",
  "/email",
  "/unsubscribe",
];

export function CouponNotice() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [show, setShow] = useState(false);

  const routeAllowed =
    pathname !== "/" && !HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));

  useEffect(() => {
    if (!routeAllowed) {
      setShow(false);
      return;
    }
    // Visa först när besökaren klickat in på minst tre sidor.
    if (countPageview() < 3) {
      setShow(false);
      return;
    }
    if (localStorage.getItem(STORAGE_KEY)) return;
    let cancelled = false;
    // Befintliga kunder (inloggade) ska inte se erbjudandet.
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled || data.session) return;
      const cfg = await getPublicNoticeSettings().catch(() => ({ coupon: true }));
      if (cancelled || !cfg.coupon) return;
      setTimeout(() => {
        if (cancelled) return;
        setShow(true);
        void trackEvent("coupon_notice_shown", "TESTA20");
      }, 4000);
    });
    return () => {
      cancelled = true;
    };
  }, [routeAllowed, pathname]);

  function dismiss() {
    localStorage.setItem(STORAGE_KEY, "1");
    setShow(false);
  }

  if (!show) return null;

  return (
    <div className="fixed bottom-20 left-3 right-3 z-40 md:left-auto md:right-4 md:bottom-4 md:max-w-sm no-print">
      <div className="relative rounded-xl border border-border bg-card p-4 pr-9 shadow-lg">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Stäng erbjudande"
          className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Tag className="h-4 w-4 text-brand-accent" />
          Testa tjänsten med 20 % rabatt
        </p>
        <p className="mt-1 text-sm text-muted-foreground [text-wrap:pretty]">
          Använd koden{" "}
          <span className="font-semibold text-foreground">TESTA20</span> och få 20 % rabatt första
          månaden. Ingen bindningstid.
        </p>
        <Link
          to="/login"
          onClick={() => {
            void trackEvent("coupon_notice_cta", "TESTA20");
            dismiss();
          }}
          className="mt-3 inline-flex items-center justify-center rounded-full bg-brand-accent px-4 py-2 text-sm font-semibold text-brand-accent-foreground hover:opacity-90"
        >
          Kom igång – 299 kr/mån exkl. moms
        </Link>
      </div>
    </div>
  );
}
