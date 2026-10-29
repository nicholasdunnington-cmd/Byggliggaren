import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { QuickStartSignup } from "@/components/QuickStartSignup";

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function StickyMobileCta() {
  const [standalone, setStandalone] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setStandalone(isStandalone());
  }, []);

  const pathname = location.pathname;
  if (standalone || pathname === "/login") return null;


  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur px-4 pt-2.5 pb-3 shadow-[0_-4px_12px_-4px_rgba(0,0,0,0.08)]">
      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
        <span className="min-w-0 truncate text-muted-foreground">
          <span className="font-semibold text-foreground">299 kr/mån</span> per projekt · exkl. moms · ingen bindningstid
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
