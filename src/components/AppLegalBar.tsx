import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import logo from "@/assets/logo.webp";
import { getSiteBrand } from "@/lib/site-brand";
import { RestaurantBrand } from "@/components/personalloggen/RestaurantBrand";
import { detectLang } from "@/lib/checkin-i18n";
import { workerDict } from "@/lib/worker-i18n";

/**
 * Appskalet: villkor och integritetspolicy visas som en egen vy med loggan och ett kryss,
 * i stället för webbens meny. Visas och göms med CSS (html.app-native) så att inget blinkar förbi.
 */
export function AppLegalBar({ entreprenadkoll = false }: { entreprenadkoll?: boolean }) {
  const navigate = useNavigate();
  const [label, setLabel] = useState("Stäng");
  const restaurant = getSiteBrand() === "personalloggen";
  useEffect(() => { setLabel(entreprenadkoll ? "Stäng" : workerDict(detectLang()).closeView); }, [entreprenadkoll]);
  const close = () => {
    if (window.history.length > 1) window.history.back();
    else void navigate({ to: entreprenadkoll ? "/logga-in" : "/login" });
  };
  return (
    <header className={`app-legal-bar sticky top-(--app-safe-top) z-40 items-center justify-between gap-3 px-4 py-2.5 ${restaurant ? "bg-loggen-banner text-loggen-banner-foreground" : "border-b border-border bg-card"}`}>
      {entreprenadkoll ? <img src="/entreprenadkoll-logo.svg" alt="Entreprenadkoll" className="h-8 w-auto object-contain" /> : restaurant ? <span className="flex min-w-0 flex-1 items-center"><RestaurantBrand /></span> : <img src={logo} alt="Byggliggaren" className="h-8 w-auto rounded-md object-contain" />}
      <button type="button" onClick={close} aria-label={label} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${restaurant ? "bg-white/15 text-loggen-banner-foreground" : "bg-muted text-foreground"}`}>
        <X className="h-5 w-5" />
      </button>
    </header>
  );
}
