import { PIZZA_SITE, pizzaArticle, type PizzaArticle } from "@/lib/pizza-articles";

const OG = `${PIZZA_SITE}/pizza-og.jpg`;

function crumbs(a: PizzaArticle) {
  const list = [{ name: "Pizzaregistret", item: `${PIZZA_SITE}/` }];
  if (a.kind === "guide") list.push({ name: "Guider", item: `${PIZZA_SITE}/personalliggare-pizzeria` });
  if (a.kind === "jamforelse") list.push({ name: "Jämförelser", item: `${PIZZA_SITE}/personalliggare-pizzeria` });
  list.push({ name: a.h1, item: `${PIZZA_SITE}${a.path}` });
  return list;
}

export function pizzaArticleHead(path: string) {
  const a = pizzaArticle(path);
  if (!a) return { meta: [{ title: "Sidan hittades inte | Pizzaregistret" }, { name: "robots", content: "noindex" }] };
  const url = `${PIZZA_SITE}${a.path}`;
  return {
    meta: [
      { title: a.title },
      { name: "description", content: a.description },
      { property: "og:title", content: a.title },
      { property: "og:description", content: a.description },
      { property: "og:type", content: a.kind === "topic" ? "website" : "article" },
      { property: "og:url", content: url },
      { property: "og:site_name", content: "Pizzaregistret" },
      { property: "og:image", content: OG },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: a.title },
      { name: "twitter:description", content: a.description },
      { name: "twitter:image", content: OG },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: crumbs(a).map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
      }) },
      { type: "application/ld+json", children: JSON.stringify({
        "@context": "https://schema.org", "@type": "FAQPage",
        mainEntity: a.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      }) },
    ],
  };
}

