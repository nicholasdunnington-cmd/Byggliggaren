import { videoHeadScripts } from "@/lib/video-seo";
import { LOGGEN_FAQ } from "@/data/personalloggen-landing-faq";
import { restaurantShareMeta } from "@/lib/restaurant-share";
import { brandImageJsonLd, PUBLIC_BRAND_IMAGES } from "./public-brand-images";

const LOGGEN_URL = "https://restaurangboken.se/";
const LOGGEN_TITLE = "Schemaläggning & digital personalliggare för restaurang";
const LOGGEN_DESC =
  "Schemaläggning, digital personalliggare och egenkontroll för restaurang och café i ett system. QR-incheckning i mobilen. Första månaden gratis, 849 kr/mån.";

/** Head för restaurangboken.se – används bara när brand === "personalloggen". */
export const loggenHead = {
  meta: [
    { title: LOGGEN_TITLE },
    { name: "description", content: LOGGEN_DESC },
    { name: "robots", content: "index, follow, max-image-preview:large" },
    { property: "og:title", content: LOGGEN_TITLE },
    { property: "og:description", content: LOGGEN_DESC },
    { property: "og:type", content: "website" },
    { property: "og:url", content: LOGGEN_URL },
    { property: "og:site_name", content: "restaurangboken.se" },
    { name: "twitter:card", content: "summary_large_image" },
    ...restaurantShareMeta,
  ],
  links: [{ rel: "canonical", href: LOGGEN_URL }],
  scripts: [
    ...videoHeadScripts("personalloggen", "/"),
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "Restaurangboken",
        ...brandImageJsonLd("personalloggen"),
        url: LOGGEN_URL,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, iOS, Android",
        description: LOGGEN_DESC,
        keywords: "personalsystem restaurang, personalschema restaurang, tidrapportering restaurang, personalplanering restaurang, stämpelklocka, digital stämpelklocka, stämpelklocka restaurang, stämpelklocka café, stämpelklocka app, schemaläggning, schemaläggning café, schemaläggning restaurang, ob restaurang, tiduppföljning restaurang, personalliggare café, personalliggare restaurang, elektronisk personalliggare",
        areaServed: { "@type": "Country", name: "Sverige" },
        inLanguage: "sv-SE",
        offers: { "@type": "Offer", price: "849", priceCurrency: "SEK", url: "https://restaurangboken.se/pris", description: "Per månad, exklusive moms. Priset gäller per verksamhetsställe. Första månaden gratis." },
        publisher: {
          "@type": "Organization",
          name: "Valverick AB",
          logo: PUBLIC_BRAND_IMAGES.personalloggen.logo,
          taxID: "559573-1869",
          url: "https://restaurangboken.se",
          email: "info@restaurangboken.se",
          areaServed: "SE",
          address: { "@type": "PostalAddress", addressLocality: "Stockholm", addressCountry: "SE" },
        },
      }),
    },
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: LOGGEN_FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      }),
    },
  ],
};

