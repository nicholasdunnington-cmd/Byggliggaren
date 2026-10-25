import { restaurantShareMeta } from "@/lib/restaurant-share";

const SITE = "https://restaurangboken.se";

function makeHead(path: string, title: string, desc: string) {
  return {
    meta: [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}${path}` },
      { property: "og:site_name", content: "restaurangboken.se" },
      { name: "twitter:card", content: "summary_large_image" },
      ...restaurantShareMeta,
    ],
    links: [{ rel: "canonical", href: `${SITE}${path}` }],
  };
}

export const loggenFunktionHead = makeHead(
  "/funktion",
  "Restaurangboken | Schemaläggning & stämpelklocka",
  "Så fungerar stämpelklockan, schemaläggningen och personalliggaren för café och restaurang. Personalen stämplar in med QR-kod i mobilen.",
);

export const loggenPrisHead = makeHead(
  "/pris",
  "Personalliggare och schema: pris | Restaurangboken",
  "restaurangboken.se kostar 849 kr/mån per verksamhet exkl. moms. Schema, tiduppföljning, personalliggare, obegränsat antal anställda, app och webb.",
);

export const loggenOmOssHead = (() => {
  const h = makeHead(
    "/om-oss",
    "Om restaurangboken.se – schema & personalliggare",
    "restaurangboken.se samlar schemaläggning, stämpelklocka och personalliggare för café och restaurang. Första månaden gratis, därefter 849 kr/mån exkl. moms.",
  );
  return {
    ...h,
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Valverick AB",
          alternateName: "restaurangboken.se",
          url: "https://restaurangboken.se",
          email: "info@restaurangboken.se",
          description: "Svensk molnbaserad tjänst för schemaläggning, tidrapportering och personalliggare för caféer och restauranger.",
        }),
      },
    ],
  };
})();

