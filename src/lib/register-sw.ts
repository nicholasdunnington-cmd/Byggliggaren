// Guarded service worker registration.
// Never registers in dev, iframe preview, Lovable preview hosts, or when `?sw=off`.
// Unregisters any matching stale SW in those refused contexts.

const SW_URL = "/sw.js";

function isRefusedContext(): boolean {
  if (typeof window === "undefined") return true;
  if (!import.meta.env.PROD) return true;
  try {
    if (window.self !== window.top) return true;
  } catch {
    return true;
  }
  const host = window.location.hostname.toLowerCase();
  // Lovables förhandsvisningar (även numrerade utkast) och utvecklingsadressen får aldrig spara sidor.
  if (/\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host)) {
    const label = host.split(".")[0] ?? "";
    if (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label)) return true;
  }
  if (host === "lovableproject.com" || host.endsWith(".lovableproject.com")) return true;
  if (host === "lovableproject-dev.com" || host.endsWith(".lovableproject-dev.com")) return true;
  if (host === "beta.lovable.dev" || host.endsWith(".beta.lovable.dev")) return true;
  if (new URLSearchParams(window.location.search).get("sw") === "off") return true;
  return false;
}

async function unregisterMatching(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.allSettled(
      regs
        .filter((r) => {
          const scriptURL = r.active?.scriptURL || r.installing?.scriptURL || r.waiting?.scriptURL || "";
          return scriptURL.endsWith(SW_URL);
        })
        .map((r) => r.unregister()),
    );
  } catch {
    /* ignore */
  }
}

export function registerServiceWorker(): void {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  if (isRefusedContext()) {
    void unregisterMatching();
    return;
  }

  const register = () => {
    navigator.serviceWorker.register(SW_URL, { scope: "/" }).then(async (registration) => {
      // Sidan som just visas laddades innan tjänsten tog över; spara den så att den går att öppna utan täckning.
      try {
        const cache = await caches.open(`workbox-runtime-${registration.scope}`);
        if (!(await cache.match(window.location.pathname))) await cache.add(window.location.pathname);
        // Samma sak för sidans redan hämtade kod- och stilfiler (kommer från webbläsarens egen cache, ingen ny nedladdning).
        const assets = await caches.open("static-assets");
        const loaded = performance.getEntriesByType("resource").map((entry) => entry.name)
          .filter((url) => url.startsWith(window.location.origin) && /\.(?:js|css|woff2)$/.test(new URL(url).pathname));
        await Promise.allSettled([...new Set(loaded)].map(async (url) => { if (!(await assets.match(url))) await assets.add(url); }));
      } catch {
        /* utan betydelse */
      }
    }).catch(() => {
      /* silent */
    });
  };

  if (document.readyState === "complete") {
    register();
  } else {
    window.addEventListener("load", register, { once: true });
  }
}
