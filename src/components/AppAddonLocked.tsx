import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { APP_ADDON_WEB_TEXT } from "@/lib/app-mode";
import { AppNotice } from "@/components/AppNotice";

/**
 * Appskalet utan tillägget: sidan ser ut som vanligt, men alla fält är låsta och ljusare grå.
 * Inga priser eller köpknappar – bara var tillägget aktiveras.
 */
export function AppAddonLocked({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="max-w-3xl pb-8">
      <h1 className="text-xl font-semibold">{title}</h1>
      <AppNotice className="mt-3 flex items-start gap-2">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{APP_ADDON_WEB_TEXT}</span>
      </AppNotice>
      <fieldset disabled aria-label={`${title} – låst tills tillägget är aktiverat`} className="app-addon-locked mt-5 min-w-0">
        {children}
      </fieldset>
    </div>
  );
}
