import { useEffect, useState } from "react";
import { readAppMode } from "@/lib/app-mode";
import byggLoadingLogo from "@/assets/byggliggaren-loading-logo-transparent.png.asset.json";
import pizzaLoadingLogo from "@/assets/pizza-loading-logo.png";
import loggenLoadingLogo from "@/assets/personalloggen-loading-logo.png.asset.json";
import { getSiteBrand } from "@/lib/site-brand";
import { RestaurantStartupMark } from "@/components/personalloggen/RestaurantBrand";

const LOGOS: Record<string, string> = {
  pizza: pizzaLoadingLogo,
  personalloggen: loggenLoadingLogo.url,
  byggliggaren: byggLoadingLogo.url,
};

/**
 * Snabb splash-skärm för installerad PWA:
 * sidans bakgrund, app-ikon och en minimal roterande ring.
 * Visas endast i standalone-läge och tonar bort efter ca 700ms.
 */
export function AppSplash() {
  const [standalone, setStandalone] = useState(false);
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const [native, setNative] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isStandalone =
      readAppMode().installed;
    if (!isStandalone) {
      setVisible(false);
      return;
    }
    setStandalone(true);
    setNative(readAppMode().native);
    const fadeTimer = setTimeout(() => setFading(true), 600);
    const hideTimer = setTimeout(() => setVisible(false), 950);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!standalone || !visible) return null;

  if (getSiteBrand() === "personalloggen") return (
    <div aria-hidden className={`theme-loggen restaurant-splash fixed inset-0 z-[9999] flex items-center justify-center bg-background transition-opacity duration-300 ${fading ? "pointer-events-none opacity-0" : "opacity-100"}`}>
      <RestaurantStartupMark />
    </div>
  );

  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "var(--color-background)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "28px",
        opacity: fading ? 0 : 1,
        transition: "opacity 300ms ease-out",
        pointerEvents: fading ? "none" : "auto",
      }}
    >
      <img
        src={LOGOS[getSiteBrand()] ?? byggLoadingLogo.url}
        alt=""
        width={native && getSiteBrand() === "byggliggaren" ? 128 : 96}
        height={native && getSiteBrand() === "byggliggaren" ? 128 : 96}
        style={{
          width: native && getSiteBrand() === "byggliggaren" ? 128 : 96,
          height: native && getSiteBrand() === "byggliggaren" ? 128 : 96,
          // Byggliggaren: loggan direkt på appens bakgrund, utan vit ruta eller skugga. Pizza behåller sin ikonruta.
          ...(getSiteBrand() === "pizza"
            ? { borderRadius: 22, boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)" }
            : {}),
        }}
      />
      <span
        style={{
          width: 28,
          height: 28,
          borderRadius: "50%",
          border: "2.5px solid rgba(15, 23, 42, 0.12)",
          borderTopColor: "#0f172a",
          animation: "byggliggaren-splash-spin 700ms linear infinite",
        }}
      />
      <style>{`@keyframes byggliggaren-splash-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
