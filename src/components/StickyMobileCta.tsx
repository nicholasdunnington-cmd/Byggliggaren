import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { CtaPill } from "@/components/CtaPill";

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
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-4px_12px_-4px_rgba(0,0,0,0.08)]">
      <div className="text-sm leading-snug min-w-0">
        <div className="font-semibold text-foreground break-words [text-wrap:pretty]">299 kr/mån per projekt (exkl. moms)</div>
        <div className="text-xs text-muted-foreground break-words">Ingen bindningstid · Fortnox-integration ingår</div>
        <a
          href="/anvandarmanual.pdf"
          target="_blank"
          rel="noopener"
          className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Läs användarhandboken
        </a>
      </div>
      <CtaPill to="/login" size="sm" className="shrink-0 activate-pulse">Skapa projekt</CtaPill>
    </div>
  );
}
