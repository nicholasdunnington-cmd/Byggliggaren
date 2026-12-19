import { getSiteBrand } from "@/lib/site-brand";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  getStoredChoice,
  isConsentRequiredRegion,
  saveChoice,
  OPEN_SETTINGS_EVENT,
} from "@/lib/consent";
import { readAppMode } from "@/lib/app-mode";
import { isHandoffPath } from "@/lib/app-links";
import { useRouterState } from "@tanstack/react-router";
import { isEntreprenadkollWorkPath } from "@/lib/entreprenadkoll-host";

export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const handoff = isHandoffPath(pathname) || pathname.startsWith("/checkin") || isEntreprenadkollWorkPath(pathname);

  useEffect(() => {
    if (window.location.pathname.startsWith("/checkin")) return;
    if (isHandoffPath(window.location.pathname)) return;
    // App Store-appen mäter ingenting (se canTrack), så rutan visas aldrig där.
    if (readAppMode().native) return;
    if (getStoredChoice() === null) {
      void isConsentRequiredRegion().then((req) => {
        if (req && getStoredChoice() === null && !isHandoffPath(window.location.pathname) && !readAppMode().native) setOpen(true);
      });
    }
  }, []);

  useEffect(() => {
    const onOpen = () => { if (!readAppMode().native && !isHandoffPath(window.location.pathname)) setOpen(true); };
    window.addEventListener(OPEN_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, onOpen);
  }, []);

  if (!open || handoff) return null;

  const choose = (d: "granted" | "denied") => {
    saveChoice(d);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-labelledby="cookie-title"
      aria-describedby="cookie-text"
      // Restaurangboken: rutan får sajtens egna färger i stället för Byggliggarens blå.
      className={`${getSiteBrand() === "personalloggen" ? "theme-loggen " : ""}fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-sm rounded-lg border border-border bg-card p-3 text-card-foreground shadow-lg sm:inset-x-auto sm:left-4 sm:bottom-4`}
    >
      <p id="cookie-text" className="text-xs leading-snug text-muted-foreground">
        <span id="cookie-title" className="font-semibold text-card-foreground">Cookies. </span>
        Vi använder cookies från Google för statistik och annonsmätning. Du kan när som helst
        ändra ditt val – läs mer i vår{" "}
        <Link to="/gdpr" className="underline underline-offset-2">integritetspolicy</Link> och hos{" "}
        <a
          href="https://business.safety.google/privacy/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
        >
          Google
        </a>
        .
      </p>
      <div className="mt-2 flex gap-2">
        <Button size="sm" className="cta-start h-7 px-3 text-xs" onClick={() => choose("granted")}>Godkänn</Button>
        <Button size="sm" variant="outline" className="h-7 px-3 text-xs" onClick={() => choose("denied")}>Neka</Button>
      </div>
    </div>
  );
}
