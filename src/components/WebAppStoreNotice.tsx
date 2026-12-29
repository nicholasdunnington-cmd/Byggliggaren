import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useAppMode } from "@/lib/app-mode";
import { getSiteBrand } from "@/lib/site-brand";
import { BYGGLIGGAREN_STORE_LINKS } from "@/lib/app-store-links";
import { showWebAppStoreNotice } from "@/lib/web-app-store-notice";
import { getPublicNoticeSettings } from "@/lib/notices.functions";

/** Av/på och period styrs under Popuper & notiser i superadmin. Går inställningen inte att läsa visas tipset som förut. */
let storeNoticeAllowed: Promise<boolean> | null = null;
function loadStoreNoticeAllowed() {
  storeNoticeAllowed ??= getPublicNoticeSettings({ data: { site: getSiteBrand() } }).then((r) => r.store_notice).catch(() => true);
  return storeNoticeAllowed;
}

export function WebAppStoreNotice() {
  const mode = useAppMode();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [dismissed, setDismissed] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const candidate = showWebAppStoreNotice(mode, getSiteBrand() === "byggliggaren", pathname, dismissed);
  useEffect(() => {
    if (!candidate) return;
    let active = true;
    void loadStoreNoticeAllowed().then((ok) => { if (active) setAllowed(ok); });
    return () => { active = false; };
  }, [candidate]);
  if (!candidate || !allowed) return null;
  return (
    <aside aria-label="Byggliggarens butiksapp" className="border-b border-border bg-background text-foreground">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-2">
        <div className="min-w-0 text-xs leading-relaxed">
          <p>Byggliggaren finns även som app. Samma konto och projekt.</p>
          <div className="flex flex-wrap gap-x-4">
            {BYGGLIGGAREN_STORE_LINKS.appStore && <a className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring" href={BYGGLIGGAREN_STORE_LINKS.appStore} target="_blank" rel="noopener noreferrer">Hämta i App Store</a>}
            {BYGGLIGGAREN_STORE_LINKS.googlePlay && <a className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring" href={BYGGLIGGAREN_STORE_LINKS.googlePlay} target="_blank" rel="noopener noreferrer">Hämta på Google Play</a>}
          </div>
        </div>
        <button type="button" aria-label="Stäng butikstips" onClick={() => setDismissed(true)} className="flex size-11 items-center justify-center rounded-md text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"><X className="size-4" /></button>
      </div>
    </aside>
  );
}