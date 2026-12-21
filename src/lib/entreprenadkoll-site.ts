import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { isEntreprenadkollHost, isEntreprenadkollLegalHost } from "./entreprenadkoll-host";

export const getIsEntreprenadkollLegalSite = createIsomorphicFn()
  .server((site?: string) => isEntreprenadkollLegalHost(getRequestHeader("x-forwarded-host") || getRequestHeader("host"), site))
  .client((site?: string) => isEntreprenadkollLegalHost(window.location.hostname, site));

export const getIsEntreprenadkollSite = createIsomorphicFn()
  .server(() => isEntreprenadkollHost(getRequestHeader("x-forwarded-host") || getRequestHeader("host")))
  .client(() => isEntreprenadkollHost(window.location.hostname));

export const entreprenadkollHead = {
  meta: [
    { title: "Entreprenadkoll – avtal, ÄTA och fakturaunderlag i mobilen" },
    { name: "description", content: "Ditt jobb. Kundens klartecken. Svart på vitt. Avtal, tillägg och fakturaunderlag för små hantverksföretag. Förhandsvisning inför lansering." },
    { name: "robots", content: "noindex, nofollow" },
    { name: "author", content: "Entreprenadkoll" },
    { name: "theme-color", content: "#ffc400" },
    { name: "apple-mobile-web-app-title", content: "Entreprenadkoll" },
    { property: "og:site_name", content: "Entreprenadkoll" },
    { property: "og:title", content: "Entreprenadkoll – ditt jobb, kundens klartecken" },
    { property: "og:description", content: "Avtal, ÄTA och fakturaunderlag för den lilla hantverksfirman. Förhandsvisning inför lansering." },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://entreprenadkoll.se/" },
    { name: "twitter:card", content: "summary" },
  ],
  links: [
    { rel: "canonical", href: "https://entreprenadkoll.se/" },
    { rel: "icon", type: "image/svg+xml", href: "/entreprenadkoll-favicon.svg" },
    { rel: "apple-touch-icon", href: "/entreprenadkoll-favicon.png" },
  ],
};