import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  getStoredChoice,
  isConsentRequiredRegion,
  saveChoice,
  OPEN_SETTINGS_EVENT,
} from "@/lib/consent";

export function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (window.location.pathname.startsWith("/checkin")) return;
    if (getStoredChoice() === null) {
      void isConsentRequiredRegion().then((req) => {
        if (req && getStoredChoice() === null) setOpen(true);
      });
    }
  }, []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, onOpen);
  }, []);

  if (!open) return null;

  const choose = (d: "granted" | "denied") => {
    saveChoice(d);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-labelledby="cookie-title"
      aria-describedby="cookie-text"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl rounded-lg border border-border bg-card p-4 text-card-foreground shadow-lg sm:inset-x-auto sm:left-4 sm:bottom-4"
    >
      <h2 id="cookie-title" className="text-base font-semibold">Cookies</h2>
      <p id="cookie-text" className="mt-1 text-sm text-muted-foreground">
        Vi vill använda cookies från Google (Analytics och Ads) för att mäta besök och se vilka
        annonser som leder till registreringar. Inget sätts förrän du godkänner, och du kan ändra
        ditt val när som helst via "Cookie-inställningar" längst ner på sidan. Läs mer i vår{" "}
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
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => choose("granted")}>Godkänn</Button>
        <Button size="sm" variant="outline" onClick={() => choose("denied")}>Neka</Button>
      </div>
    </div>
  );
}
