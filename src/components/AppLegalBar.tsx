import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import logo from "@/assets/logo.webp";
import { detectLang } from "@/lib/checkin-i18n";
import { workerDict } from "@/lib/worker-i18n";

/**
 * Appskalet: villkor och integritetspolicy visas som en egen vy med loggan och ett kryss,
 * i stället för webbens meny. Visas och göms med CSS (html.app-native) så att inget blinkar förbi.
 */
export function AppLegalBar() {
  const navigate = useNavigate();
  const [label, setLabel] = useState("Stäng");
  useEffect(() => { setLabel(workerDict(detectLang()).closeView); }, []);
  const close = () => {
    if (window.history.length > 1) window.history.back();
    else void navigate({ to: "/login" });
  };
  return (
    <header className="app-legal-bar sticky top-(--app-safe-top) z-40 items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5">
      <img src={logo} alt="Byggliggaren" className="h-8 w-auto rounded-md object-contain" />
      <button type="button" onClick={close} aria-label={label} className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-foreground">
        <X className="h-5 w-5" />
      </button>
    </header>
  );
}
