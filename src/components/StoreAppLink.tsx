import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readAppMode } from "@/lib/app-mode";
import type { StoreLinks } from "@/lib/app-store-links";

/**
 * Länk till appen i App Store (iPhone/iPad) eller Google Play (Android).
 * Visas bara i mobilens webbläsare, aldrig inuti den installerade appen.
 */
export function StoreAppLink({ links, label, className }: { links: StoreLinks; label: string; className?: string }) {
  const [href, setHref] = useState<string | null>(null);
  useEffect(() => {
    if (readAppMode().installed) return;
    const ua = navigator.userAgent || "";
    const ios = /iphone|ipad|ipod/i.test(ua) || (/Mac/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
    if (ios && links.appStore) setHref(links.appStore);
    else if (/android/i.test(ua) && links.googlePlay) setHref(links.googlePlay);
  }, [links.appStore, links.googlePlay]);
  if (!href) return null;
  return (
    <Button asChild variant="ghost" className={className}>
      <a href={href} target="_blank" rel="noopener noreferrer"><Smartphone className="h-4 w-4" />{label}</a>
    </Button>
  );
}
