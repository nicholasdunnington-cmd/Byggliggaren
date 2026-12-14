import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readAppMode } from "@/lib/app-mode";
import type { StoreLinks } from "@/lib/app-store-links";

/**
 * Länk till appen i App Store. Visas bara på iPhone/iPad i webbläsaren: inte i appen,
 * och inte på andra telefoner så länge appen saknar butikslänk där.
 */
export function StoreAppLink({ links, label, className }: { links: StoreLinks; label: string; className?: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const ua = navigator.userAgent || "";
    const ios = /iphone|ipad|ipod/i.test(ua) || (/Mac/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
    setShow(ios && !readAppMode().installed);
  }, []);
  if (!show || !links.appStore) return null;
  return (
    <Button asChild variant="ghost" className={className}>
      <a href={links.appStore} target="_blank" rel="noopener noreferrer"><Smartphone className="h-4 w-4" />{label}</a>
    </Button>
  );
}
