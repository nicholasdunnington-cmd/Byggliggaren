import { videoHeadScripts } from "@/lib/video-seo";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense, useEffect, useState } from "react";
import { AppLoadingMark } from "@/components/AppLoadingMark";
import { ENTREPRENADKOLL_LANDING, LANDING_COMPONENTS, preloadLanding } from "@/lib/landing-components";
import { entreprenadkollHead, getIsEntreprenadkollSite } from "@/lib/entreprenadkoll-site";
import { pizzaHead } from "@/lib/pizza-landing-head";
import { loggenHead } from "@/lib/personalloggen-landing-head";
import { getSiteBrand, readPreviewSite } from "@/lib/site-brand";
import { FAQ_ITEMS } from "@/data/landing-faq";
import { aggregateRatingJsonLd, reviewsJsonLd } from "@/data/google-reviews";
import landingHero from "@/assets/byggliggaren-qr-incheckning-film.webp.asset.json";
import heroAppWebblasareAsset from "@/assets/hero-app-webblasare.png.asset.json";
import heroPersonalliggareUtanKrangelAsset from "@/assets/personalliggare-utan-krangel-hero.png.asset.json";
import { brandImageJsonLd, PUBLIC_BRAND_IMAGES } from "@/lib/public-brand-images";

const heroAppWebblasare = heroAppWebblasareAsset.url;
const heroPersonalliggareUtanKrangel = heroPersonalliggareUtanKrangelAsset.url;

export const Route = createFileRoute("/")({
  head: ({ loaderData }) => loaderData?.isEntreprenadkoll ? entreprenadkollHead : loaderData?.brand === "personalloggen" ? loggenHead : loaderData?.brand === "pizza" ? pizzaHead : ({
    meta: [
      { title: "Elektronisk personalliggare för bygg – 299 kr/mån | Byggliggaren" },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      {
        name: "description",
        content:
          "Elektronisk personalliggare för bygg med QR-incheckning, 299 kr/mån exkl. moms. Digital entreprenaddagbok, skyddsrond och arbetsmiljö som valfritt tillägg: 229 kr/mån exkl. moms.",
      },

      { property: "og:title", content: "Elektronisk personalliggare för bygg – 299 kr/mån | Byggliggaren" },
      { name: "twitter:title", content: "Elektronisk personalliggare för bygg – 299 kr/mån | Byggliggaren" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare för bygg med QR-incheckning, 299 kr/mån exkl. moms. Digital entreprenaddagbok, skyddsrond och arbetsmiljö som valfritt tillägg: 229 kr/mån exkl. moms.",
      },

      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://byggliggaren.com/" },
      { property: "og:image", content: `https://byggliggaren.com${heroAppWebblasare}` },
      { property: "og:image:alt", content: "Byggliggaren – enkel personalliggare i app eller webbläsare" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `https://byggliggaren.com${heroAppWebblasare}` },

    ],

    links: [
      { rel: "canonical", href: "https://byggliggaren.com/" },
      // Förhandsladda hjältebilden (LCP) så första intrycket kommer direkt.
      {
        rel: "preload",
        as: "image",
        href: landingHero.url,
        fetchPriority: "high",
      },
      { rel: "preconnect", href: "https://www.googletagmanager.com" },
    ],

    scripts: [
      ...videoHeadScripts("byggliggaren", "/"),
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Byggliggaren",
          ...brandImageJsonLd("byggliggaren"),
          alternateName: ["Personalliggare.io", "Personalliggare"],
          url: "https://byggliggaren.com",
          sameAs: ["https://personalliggare.io"],
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web, iOS, Android",
          description:
            "Enkel elektronisk personalliggare för byggbranschen. Använd direkt i webbläsaren utan installation, eller hämta appen i App Store — appen ingår kostnadsfritt i priset. Integration mot Fortnox för bokföring, fakturering och lön ingår. Uppfyller Skatteverkets krav, incheckning via QR-kod i mobilen.",
          featureList: [
            "QR-incheckning i mobilen utan app",
            "Live-vy över närvaro på arbetsplatsen",
            "Export till CSV, PDF och SKV-XML",
            "Integration mot Fortnox för bokföring, fakturering och lön",
            "Obegränsat antal personer och underentreprenörer",
            "22 språk vid in- och utcheckning",
          ],
          offers: {
            "@type": "Offer",
            price: "299",
            priceCurrency: "SEK",
            description: "299 kr per månad och projekt · webb, app och Fortnox-integration ingår",
          },
          aggregateRating: aggregateRatingJsonLd(),
          review: reviewsJsonLd(),

        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          "@id": "https://byggliggaren.com/#organization",
          name: "Byggliggaren",
          legalName: "Valverick AB",
          alternateName: "Personalliggare.io",
          url: "https://byggliggaren.com",
          email: "info@byggliggaren.com",
          identifier: { "@type": "PropertyValue", propertyID: "Organisationsnummer", value: "559573-1869" },
          address: { "@type": "PostalAddress", addressLocality: "Stockholm", addressCountry: "SE" },
          logo: PUBLIC_BRAND_IMAGES.byggliggaren.logo,
          description:
            "Svenskt företag som erbjuder en enkel elektronisk personalliggare för byggbranschen och andra branscher med lagkrav på personalliggare. Tjänsten hjälper kunder att möta Skatteverkets krav.",
          foundingLocation: { "@type": "Country", name: "Sverige" },
          areaServed: "SE",
          knowsAbout: [
            "personalliggare",
            "elektronisk personalliggare",
            "e-liggare",
            "Skatteverkets krav på personalliggare",
            "byggarbetsplats",
          ],
          sameAs: ["https://personalliggare.io"],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ_ITEMS.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ImageObject",
          contentUrl: `https://byggliggaren.com${heroPersonalliggareUtanKrangel}`,
          url: `https://byggliggaren.com${heroPersonalliggareUtanKrangel}`,
          name: "Personalliggare utan krångel – Byggliggaren",
          caption:
            "Personalliggare för bygg – byggarbetare visar Byggliggaren-appen med QR-incheckning på byggarbetsplats. Elektronisk personalliggare i app och webbläsare som uppfyller Skatteverkets krav.",
          description:
            "Personalliggare utan krångel – Byggliggaren är en elektronisk personalliggare för byggbranschen. QR-incheckning i mobilen, fungerar i app och webbläsare, uppfyller Skatteverkets krav på elektronisk personalliggare.",
          keywords:
            "personalliggare, elektronisk personalliggare, elektronisk personalliggare, personalliggare bygg, personalliggare app, Byggliggaren",
          representativeOfPage: true,
          creditText: "Byggliggaren",
          creator: { "@type": "Organization", name: "Byggliggaren" },
          copyrightNotice: "© Byggliggaren",
          license: "https://byggliggaren.com/terms",
          acquireLicensePage: "https://byggliggaren.com/om-oss",
        }),
      },
    ],
  }),
  loader: async () => {
    const brand = getSiteBrand();
    const isEntreprenadkoll = getIsEntreprenadkollSite();
    if (isEntreprenadkoll) await ENTREPRENADKOLL_LANDING.preload?.();
    else await preloadLanding(brand);
    return { brand, isEntreprenadkoll };
  },
  component: HomeSwitch,
});

function HomeSwitch() {
  const { brand, isEntreprenadkoll } = Route.useLoaderData();
  const [previewSite, setPreviewSite] = useState<string | null>(null);
  useEffect(() => {
    setPreviewSite(readPreviewSite());
  }, []);
  const effective = previewSite ?? brand;
  const Landing = isEntreprenadkoll ? ENTREPRENADKOLL_LANDING : LANDING_COMPONENTS[effective === "personalloggen" ? "personalloggen" : effective === "pizza" ? "pizza" : "byggliggaren"];
  return <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-background"><AppLoadingMark /></div>}><Landing /></Suspense>;
}

