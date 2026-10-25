const SITE = "https://pizzaregistret.se";

function makeHead(path: string, title: string, desc: string) {
  return {
    meta: [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}${path}` },
      { property: "og:site_name", content: "Pizzaregistret" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: `${SITE}/pizza-og.jpg` },
      { name: "twitter:image", content: `${SITE}/pizza-og.jpg` },
    ],
    links: [{ rel: "canonical", href: `${SITE}${path}` }],
  };
}

export const pizzaFunktionHead = makeHead(
  "/funktion",
  "Så fungerar personalliggare för pizzeria | Pizzaregistret",
  "Så fungerar Pizzaregistret: skapa verksamhet, sätt upp QR-koden, personalen checkar in på datorn eller mobilen. Redo för Skatteverkets kontroll.",
);

export const PRIS_FAQ = [
  { q: "Har ni bindningstid?", a: "Nej. Du kan avsluta verksamheten när du vill." },
  { q: "Har jag flera pizzerior?", a: "Varje verksamhet kostar 299 kr/mån. Allt hanteras från samma inloggning." },
  { q: "Behöver jag köpa utrustning?", a: "Nej. Det räcker med en dator, iPad eller personalens egna mobiler." },
];

export const pizzaPrisHead = {
  ...makeHead(
    "/pris",
    "Pris personalliggare pizzeria – 299 kr/mån | Pizzaregistret",
    "Pizzaregistret kostar 299 kr/mån per verksamhet exkl. moms. Första månaden gratis, obegränsat antal anställda, 22 språk och ingen bindningstid.",
  ),
  scripts: [{ type: "application/ld+json", children: JSON.stringify({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: PRIS_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }) }],
};

export const pizzaOmOssHead = (() => {
  const h = makeHead(
    "/om-oss",
    "Om Pizzaregistret – personalliggare för pizzerior",
    "Pizzaregistret är en svensk personalliggare byggd för pizzerior. Första månaden gratis, därefter 299 kr/mån exkl. moms, webb och app ingår.",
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
          alternateName: "Pizzaregistret",
          url: "https://pizzaregistret.se",
          email: "info@pizzaregistret.se",
          description: "Svensk molnbaserad personalliggare för pizzerior.",
        }),
      },
    ],
  };
})();

