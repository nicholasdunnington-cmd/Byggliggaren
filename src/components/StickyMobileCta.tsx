import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { QuickStartSignup } from "@/components/QuickStartSignup";
import type { SiteBrand } from "@/lib/site-brand";
import { RESTAURANT_MANUAL_PATH } from "@/lib/restaurant-manual";

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function StickyMobileCta({ brand = "byggliggaren" }: { brand?: SiteBrand }) {
  const [standalone, setStandalone] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setStandalone(isStandalone());
  }, []);

  const pathname = location.pathname;
  if (standalone || pathname === "/login") return null;

  if (brand !== "byggliggaren") {
    return (
      <div className={"brand-signup-bar md:hidden fixed bottom-0 inset-x-0 z-40 border-t px-4 pt-2.5 " + (brand === "personalloggen" ? "restaurant-signup-bar text-foreground" : "border-border bg-surface")}>
        <div className={"mb-2 flex justify-between gap-x-3 text-xs " + (brand === "personalloggen" ? "flex-wrap items-center gap-y-0.5 leading-normal" : "items-start leading-relaxed")}>
          {brand === "personalloggen" ? (
            <>
              <p className="font-semibold text-foreground">Första månaden gratis</p>
              <a href={RESTAURANT_MANUAL_PATH} target="_blank" rel="noopener" className="inline-flex shrink-0 items-center gap-1 font-semibold text-foreground hover:underline">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Handbok
              </a>
              <p className="w-full text-muted-foreground">Sedan 849 kr/mån · exkl. moms · ingen bindningstid</p>
            </>
          ) : (
          <div className="min-w-0">
            <p className="font-semibold text-primary">Första månaden gratis</p>
            <p className="text-muted-foreground">Sedan 299 kr/mån · exkl. moms · ingen bindningstid</p>
          </div>
          )}
        </div>
        <QuickStartSignup compact brand={brand} />
      </div>
    );
  }


  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background px-4 pt-2.5 pb-3 shadow-[0_-6px_20px_-6px_rgba(0,0,0,0.18)]">
      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
        <span className="min-w-0 truncate text-muted-foreground">
          <span className="font-semibold text-foreground">299 kr/mån</span> · exkl. moms · ingen bindningstid
        </span>
        <a href="/anvandarmanual.pdf" target="_blank" rel="noopener" className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Handbok
        </a>
      </div>
      <QuickStartSignup compact />
    </div>
  );
}
