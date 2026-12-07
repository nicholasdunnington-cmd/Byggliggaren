import { useEffect } from "react";
import { appLinkTarget } from "@/lib/app-links";
import { nativePlugin } from "@/lib/native-bridge";

const LAUNCH_KEY = "app-link-launch";

/**
 * Appskalet: när telefonen öppnar appen via en länk till byggliggaren.com (QR-skylten skannad med kameran,
 * eller inloggningslänken i mejlet) visar appen den sidan. Gör inget i en vanlig webbläsare eller en äldre appversion.
 */
export function AppLinkListener() {
  useEffect(() => {
    const app = nativePlugin("App");
    if (!app) return;
    const open = (url: unknown) => {
      const target = appLinkTarget(url);
      // Samma länk kan komma två gånger vid uppstart; sidan som redan visas laddas inte om.
      if (!target || target === window.location.pathname + window.location.search) return;
      window.location.assign(target);
    };
    const stop = app.on("appUrlOpen", (data) => open((data as { url?: unknown } | null)?.url));
    // Länken som startade appen ligger kvar så länge appen kör: hantera den en gång, inte vid varje sidbyte.
    void app.call("getLaunchUrl").then((result) => {
      const url = (result as { url?: unknown } | null)?.url;
      if (typeof url !== "string") return;
      try {
        if (window.sessionStorage.getItem(LAUNCH_KEY) === url) return;
        window.sessionStorage.setItem(LAUNCH_KEY, url);
      } catch { return; }
      open(url);
    }).catch(() => undefined);
    return stop;
  }, []);
  return null;
}
