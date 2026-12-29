import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { X, Tag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent, isFlyerVisitor } from "@/lib/tracker";
import { getPublicNoticeSettings } from "@/lib/notices.functions";
import { getPublicCouponOffer } from "@/lib/coupons.functions";
import { getSiteBrand } from "@/lib/site-brand";
import { Button } from "@/components/ui/button";

const PAGEVIEW_KEY = "coupon-notice:pageviews";

type Offer = {
  code: string;
  percent: number;
  trialDays: number;
  remaining: number | null;
};

// Räkna unika sidvisningar (session) – kupongen visas först från tredje sidan.
function countPageview(): number {
  try {
    const key = `${PAGEVIEW_KEY}:${getSiteBrand()}`;
    const seen: string[] = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    const path = window.location.pathname;
    if (!seen.includes(path)) {
      seen.push(path);
      sessionStorage.setItem(key, JSON.stringify(seen.slice(-50)));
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
  const [offer, setOffer] = useState<Offer | null>(null);

  const routeAllowed =
    pathname !== "/" && !HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));

  useEffect(() => {
    setOffer(null);
    const site = getSiteBrand();
    if (!routeAllowed) {
      setOffer(null);
      return;
    }
    // Flygbladsbesökare (landade på /testa) erbjuds aldrig kupongen.
    if (isFlyerVisitor()) {
      setOffer(null);
      return;
    }
    // Visa först när besökaren klickat in på minst tre sidor.
    if (countPageview() < 3) {
      setOffer(null);
      return;
    }
    let cancelled = false;
    // Befintliga kunder (inloggade) ska inte se erbjudandet.
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled || data.session) return;
      const cfg = await getPublicNoticeSettings({ data: { site } }).catch(() => ({ coupon: true }));
      if (cancelled || !cfg.coupon) return;
      const current = (await getPublicCouponOffer({ data: { site } }).catch(() => null)) as Offer | null;
      if (cancelled || !current) return;
      if (localStorage.getItem(`coupon-notice:${current.code.toLowerCase()}:dismissed`)) return;
      setTimeout(() => {
        if (cancelled) return;
        setOffer(current);
        void trackEvent("coupon_notice_shown", current.code);
      }, 4000);
    });
    return () => {
      cancelled = true;
    };
  }, [routeAllowed, pathname]);

  function dismiss() {
    if (offer) localStorage.setItem(`coupon-notice:${offer.code.toLowerCase()}:dismissed`, "1");
    setOffer(null);
  }

  if (!offer) return null;

  return (
    <div className="fixed bottom-20 left-3 right-3 z-40 md:left-auto md:right-4 md:bottom-4 md:max-w-sm no-print">
      <div className="relative rounded-xl border border-border bg-card p-4 pr-9 shadow-lg">
       <Button
          type="button"
           variant="ghost"
           size="icon"
          onClick={dismiss}
          aria-label="Stäng erbjudande"
          className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
         </Button>
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Tag className="h-4 w-4 text-brand-accent" />
          {offer.trialDays ? `Testa gratis i ${offer.trialDays} dagar` : `Testa tjänsten med ${offer.percent} % rabatt`}
        </p>
        <p className="mt-1 text-sm text-muted-foreground [text-wrap:pretty]">
          Använd koden <span className="font-semibold text-foreground">{offer.code}</span>
          {offer.trialDays
            ? ` och använd tjänsten gratis i ${offer.trialDays} dagar. Kortuppgifter anges, men inget dras om du avbryter inom ${offer.trialDays} dagar.`
            : ` och få ${offer.percent} % rabatt första månaden.`}{" "}
          Ingen bindningstid.
          {offer.remaining !== null && offer.remaining <= 25 && (
            <span className="block mt-1 text-xs">Bara {offer.remaining} platser kvar.</span>
          )}
        </p>
        <Link
          to="/login"
          onClick={() => {
            void trackEvent("coupon_notice_cta", offer.code);
            dismiss();
          }}
          className="mt-3 inline-flex items-center justify-center rounded-full bg-brand-accent px-4 py-2 text-sm font-semibold text-brand-accent-foreground hover:opacity-90"
        >
          {offer.trialDays ? "Starta gratis provperiod" : "Kom igång med rabatt"}
        </Link>
      </div>
    </div>
  );
}
