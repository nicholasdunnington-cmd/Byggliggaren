import { PIZZA_FAQ } from "@/data/pizza-landing-faq";

const PIZZA_URL = "https://pizzaregistret.se/";
const PIZZA_TITLE = "Personalliggare pizzeria & pizzerior | Pizzaregistret";
const PIZZA_DESC =
  "Personalliggare för pizzeria, pizzerior och pizza – första månaden gratis, sedan 299 kr/mån. App eller iPad, obegränsat antal anställda, 22 språk.";

/** Head för pizzadomänerna – används bara när brand === "pizza". */
export const pizzaHead = {
  meta: [
    { title: PIZZA_TITLE },
    { name: "description", content: PIZZA_DESC },
    { property: "og:title", content: PIZZA_TITLE },
    { property: "og:description", content: PIZZA_DESC },
    { property: "og:type", content: "website" },
    { property: "og:url", content: PIZZA_URL },
    { property: "og:site_name", content: "Pizzaregistret" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:image", content: "https://pizzaregistret.se/pizza-og.jpg" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "Pizzaregistret – Personalliggaren för Pizzerior" },
    { name: "twitter:image", content: "https://pizzaregistret.se/pizza-og.jpg" },
  ],
  links: [{ rel: "canonical", href: PIZZA_URL }],
  scripts: [
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "Pizzaregistret",
        url: PIZZA_URL,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, iOS, Android",
        description: PIZZA_DESC,
        keywords: "personalliggare pizzeria, pizzeria personalliggare, personalliggare pizzerior, personalliggare för pizzerior, pizza personalliggare, personalliggare pizza, elektronisk personalliggare pizzeria, elektronisk personalliggare pizzerior",
        offers: { "@type": "Offer", price: "299", priceCurrency: "SEK" },
        publisher: {
          "@type": "Organization",
          name: "Valverick AB",
          email: "info@pizzaregistret.se",
          address: { "@type": "PostalAddress", addressLocality: "Stockholm", addressCountry: "SE" },
        },
      }),
    },
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: PIZZA_FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      }),
    },
  ],
};

