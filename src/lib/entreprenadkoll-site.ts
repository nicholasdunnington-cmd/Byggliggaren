import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { isEntreprenadkollHost, isEntreprenadkollLegalHost } from "./entreprenadkoll-host";
import { brandImageJsonLd, PUBLIC_BRAND_IMAGES } from "./public-brand-images";

export const getIsEntreprenadkollLegalSite = createIsomorphicFn()
  .server((site?: string) => isEntreprenadkollLegalHost(getRequestHeader("x-forwarded-host") || getRequestHeader("host"), site))
  .client((site?: string) => isEntreprenadkollLegalHost(window.location.hostname, site));

export const getIsEntreprenadkollSite = createIsomorphicFn()
  .server(() => isEntreprenadkollHost(getRequestHeader("x-forwarded-host") || getRequestHeader("host")))
  .client(() => isEntreprenadkollHost(window.location.hostname));

const EK_ORIGIN = "https://entreprenadkoll.se";
const EK_TITLE = "Entreprenadkoll – avtal, ÄTA och fakturaunderlag för hantverkare";
const EK_DESCRIPTION = "App för hantverkare: skriv avtal, få kundens klartecken på ÄTA-arbeten via en personlig länk och samla fakturaunderlag med ROT-uppgifter. 329 kr/mån exkl. moms, 30 dagar gratis.";
const EK_SHARE_IMAGE = `${EK_ORIGIN}/entreprenadkoll-og.jpg`;

/** Sitewide defaults for every Entreprenadkoll page; page titles, canonical and indexing rules belong to each page. */
export const entreprenadkollRootHead = {
  meta: [
    { title: "Entreprenadkoll" },
    { name: "description", content: EK_DESCRIPTION },
    { name: "author", content: "Entreprenadkoll" },
    { name: "theme-color", content: "#ffc400" },
    { name: "apple-mobile-web-app-title", content: "Entreprenadkoll" },
    { name: "google-site-verification", content: "rzU0OZugoQh0Y6yN-On3NjoAi6JGowUy5ZEl0iafUEE" },
    { name: "msvalidate.01", content: "46954DEB6A50F7D2A64A5937604C8053" },
    { property: "og:site_name", content: "Entreprenadkoll" },
    { property: "og:locale", content: "sv_SE" },
    { property: "og:type", content: "website" },
  ],
  links: [
    { rel: "icon", type: "image/svg+xml", href: "/entreprenadkoll-favicon.svg" },
    { rel: "apple-touch-icon", href: "/entreprenadkoll-favicon.png" },
  ],
};

const EK_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${EK_ORIGIN}/#organization`,
      name: "Entreprenadkoll",
      url: `${EK_ORIGIN}/`,
      logo: PUBLIC_BRAND_IMAGES.entreprenadkoll.logo,
      email: "info@entreprenadkoll.se",
      parentOrganization: { "@type": "Organization", name: "Valverick AB" },
    },
    { "@type": "WebSite", "@id": `${EK_ORIGIN}/#website`, url: `${EK_ORIGIN}/`, name: "Entreprenadkoll", inLanguage: "sv-SE", publisher: { "@id": `${EK_ORIGIN}/#organization` } },
    {
      "@type": "SoftwareApplication",
      "@id": `${EK_ORIGIN}/#app`,
      name: "Entreprenadkoll",
      url: `${EK_ORIGIN}/`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: "sv-SE",
      description: EK_DESCRIPTION,
      ...brandImageJsonLd("entreprenadkoll"),
      publisher: { "@id": `${EK_ORIGIN}/#organization` },
      offers: { "@type": "Offer", price: "329", priceCurrency: "SEK", description: "329 kr per månad exklusive moms per person, 30 dagars gratis provperiod" },
    },
  ],
};

/** The public front page on entreprenadkoll.se: the only Entreprenadkoll page written for search. */
export const entreprenadkollHead = {
  meta: [
    { title: EK_TITLE },
    { name: "description", content: EK_DESCRIPTION },
    { name: "robots", content: "index, follow, max-image-preview:large" },
    { property: "og:title", content: EK_TITLE },
    { property: "og:description", content: EK_DESCRIPTION },
    { property: "og:type", content: "website" },
    { property: "og:url", content: `${EK_ORIGIN}/` },
    { property: "og:image", content: EK_SHARE_IMAGE },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "Hantverkare ser över jobbet i mobilen" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: EK_TITLE },
    { name: "twitter:description", content: EK_DESCRIPTION },
    { name: "twitter:image", content: EK_SHARE_IMAGE },
  ],
  links: [{ rel: "canonical", href: `${EK_ORIGIN}/` }],
  scripts: [{ type: "application/ld+json", children: JSON.stringify(EK_STRUCTURED_DATA) }],
};
