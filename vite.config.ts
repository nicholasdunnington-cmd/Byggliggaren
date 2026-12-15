// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import path from "node:path";
import { loadEnv } from "vite";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

// Load non-VITE_ env vars into process.env for server-side code (email server routes
// need SUPABASE_SERVICE_ROLE_KEY etc.). Do NOT expose these to the client bundle.
const serverEnv = loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), "");
Object.assign(process.env, serverEnv);

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// @cloudflare/vite-plugin builds from this — wrangler.jsonc main alone is insufficient.
export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    // Pre-bundle the router/SSR runtime that Vite otherwise discovers only after the
    // first page load. A late discovery re-optimises deps mid-session, leaving the open
    // tab with two React copies ("resolveDispatcher().use" crash in TanStack's Await).
    optimizeDeps: {
      include: [
        "@tanstack/router-core",
        "@tanstack/router-core/ssr/client",
        "@tanstack/router-core/ssr/server",
        "@tanstack/router-core/isServer",
        "@tanstack/history",
        "seroval",
        "h3-v2",
        "maplibre-gl",
      ],
    },
    resolve: {
      alias: {
        "entities/lib/decode.js": path.resolve(
          process.cwd(),
          "node_modules/entities/lib/decode.js",
        ),
        "entities/lib/encode.js": path.resolve(
          process.cwd(),
          "node_modules/entities/lib/encode.js",
        ),
        entities: path.resolve(process.cwd(), "node_modules/entities"),
      },
    },
    plugins: [
      VitePWA({
        registerType: "autoUpdate",
        injectRegister: null,
        devOptions: { enabled: false },
        filename: "sw.js",
        manifest: false,
        // Webbläsarens filer ligger i dist/client; med standardmappen pekar listan på /client/… som inte finns,
        // och då installeras aldrig tjänsten (sidorna gick inte att öppna utan täckning).
        outDir: "dist/client",
        workbox: {
          // Varken bilder eller appens alla kodfiler (drygt 6 MB) förhämtas vid första besöket (sparar mobildata);
          // de sparas i stället när de faktiskt används (se "static-assets" och "images" nedan).
          globPatterns: ["**/*.{css,ico,woff2}"],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          globIgnores: ["**/push-sw.js", "**/sw.js", "**/workbox-*.js"],
          // Sidorna renderas på servern, så det finns ingen index.html att falla tillbaka på.
          navigateFallback: null,
          runtimeCaching: [
            {
              // Nätet först: en sparad sida visas bara när nätet inte svarar. Inloggning och API sparas aldrig.
              urlPattern: ({ request, url }) =>
                request.mode === "navigate" && !/^\/(?:api\/|~oauth|auth)/.test(url.pathname),
              handler: "NetworkFirst",
              options: { networkTimeoutSeconds: 8 },
            },
            {
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin && /\.(?:js|css|woff2)$/.test(url.pathname),
              handler: "CacheFirst",
              options: {
                cacheName: "static-assets",
                expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
            {
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin && /\.(?:png|jpg|jpeg|svg|webp|ico)$/.test(url.pathname),
              handler: "CacheFirst",
              options: {
                cacheName: "images",
                expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
          ],
        },
      }),
    ],
  },
});
