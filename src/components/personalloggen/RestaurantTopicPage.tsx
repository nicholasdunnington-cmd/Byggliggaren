import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoggenHeader, LoggenFooter } from "./LoggenLanding";
import { RESTAURANT_TOPICS, RESTAURANT_TOPIC_FAQ, type RestaurantTopic, type RestaurantTopicSection } from "@/lib/restaurant-topics";
import { trackRestaurantCta } from "@/lib/restaurant-cta-tracking";
import { restaurantShareMeta } from "@/lib/restaurant-share";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { StoreBadges } from "@/components/StoreBadges";
import { RESTAURANGBOKEN_STORE_LINKS } from "@/lib/app-store-links";

export function restaurantTopicHead(topic: RestaurantTopic) {
  const page = RESTAURANT_TOPICS[topic];
  const url = `https://restaurangboken.se${page.path}`;
  const faq = RESTAURANT_TOPIC_FAQ[topic] ?? [];
  return {
    meta: [
      { title: page.title }, { name: "description", content: page.description },
      { property: "og:title", content: page.title }, { property: "og:description", content: page.description },
      { property: "og:type", content: "website" }, { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" }, ...restaurantShareMeta,
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Restaurangboken", item: "https://restaurangboken.se/" },
        { "@type": "ListItem", position: 2, name: page.heading, item: url },
      ],
    }) }, { type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Restaurangboken", url,
      applicationCategory: "BusinessApplication", operatingSystem: "Web, iOS, Android", description: page.description, inLanguage: "sv-SE",
      offers: { "@type": "Offer", price: "849", priceCurrency: "SEK", url: "https://restaurangboken.se/pris", description: "Per månad, exklusive moms. Första månaden gratis." },
    }) }, ...(faq.length ? [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    }) }] : [])],
  };
}

export function RestaurantTopicPage({ topic }: { topic: RestaurantTopic }) {
  const page = RESTAURANT_TOPICS[topic];
  const sections: RestaurantTopicSection[] = page.sections;
  const faq = RESTAURANT_TOPIC_FAQ[topic] ?? [];
  return <div className="theme-loggen min-h-screen bg-background text-foreground pb-10">
    <LoggenHeader />
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <Link to="/" className="text-sm text-muted-foreground underline">Restaurangboken</Link>
      <h1 className="mt-5 text-3xl font-semibold leading-tight md:text-4xl">{page.heading}</h1>
      <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{page.intro}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild size="lg" className="rounded-full"><Link to="/login" onClick={() => trackRestaurantCta("signup", `${topic}_top`)}>Prova gratis i 30 dagar <ArrowRight /></Link></Button>
        <Button asChild variant="outline" size="lg" className="rounded-full"><Link to="/pris" onClick={() => trackRestaurantCta("pricing", `${topic}_top`)}>Se pris och vad som ingår</Link></Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">849 kr/mån exkl. moms per verksamhet · Obegränsat antal anställda · Ingen extra hårdvara · Ingen bindningstid</p>
      {topic === "app" ? <div className="mt-4"><StoreBadges links={RESTAURANGBOKEN_STORE_LINKS} showGooglePlay={false} /></div> : null}
      {topic === "template" ? <div className="mt-4"><Button asChild size="lg" variant="secondary"><a href="/downloads/schemamall-restaurang.xlsx" download>Ladda ner schemamallen (Excel)</a></Button></div> : null}
      <article className="mt-10 space-y-9">
        {sections.map((section) => <section key={section.heading}>
          <h2 className="text-xl font-semibold md:text-2xl">{section.heading}</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">{section.text}</p>
          {section.links?.length ? <p className="mt-2 leading-relaxed text-muted-foreground">Läs mer: {section.links.map((key, i) => <span key={key}>{i > 0 ? " · " : null}<Link to={RESTAURANT_TOPICS[key].path} className="text-primary underline underline-offset-2">{RESTAURANT_TOPICS[key].anchor}</Link></span>)}</p> : null}
          {section.cite ? <p className="mt-2 text-sm text-muted-foreground">Källa: <a href={section.cite.href} target="_blank" rel="noopener" className="text-primary underline underline-offset-2">{section.cite.label}</a></p> : null}
          {section.source ? <SkatteverketSource topic="restaurant" /> : null}
        </section>)}
      </article>
      {faq.length ? <section className="mt-10 space-y-3">
        <h2 className="text-xl font-semibold md:text-2xl">Vanliga frågor</h2>
        {faq.map((f) => <details key={f.q} className="rounded-xl border border-border bg-card p-4">
          <summary className="cursor-pointer font-semibold">{f.q}</summary>
          <p className="mt-2 leading-relaxed text-muted-foreground">{f.a}</p>
        </details>)}
      </section> : null}
      <section className="mt-10 rounded-xl border border-border bg-card p-5 md:p-6">
        <h2 className="text-xl font-semibold">Prova Restaurangboken gratis i 30 dagar</h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">Schemaläggning, stämpelklocka, tidrapportering och digital personalliggare i samma tjänst. Därefter 849 kr/mån exkl. moms per verksamhet, med obegränsat antal anställda och utan bindningstid.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button asChild size="lg" className="rounded-full"><Link to="/login" onClick={() => trackRestaurantCta("signup", `${topic}_bottom`)}>Prova gratis i 30 dagar <ArrowRight /></Link></Button>
          <Button asChild variant="outline" size="lg"><Link to="/kontakt" onClick={() => trackRestaurantCta("contact", `${topic}_bottom`)}>Kontakta oss</Link></Button>
        </div>
      </section>
      <p className="mt-9 border-t border-border pt-5 text-sm text-muted-foreground">Avsändare: Restaurangboken, Valverick AB. <Link to="/om-oss" className="underline text-primary">Om oss</Link> · <Link to="/kontakt" className="underline text-primary">Kontakt</Link></p>
      <nav aria-label="Relaterade ämnen" className="mt-8 space-y-3">
        {Object.entries(RESTAURANT_TOPICS).filter(([key]) => key !== topic).map(([key, item]) => <Link key={key} to={item.path} className="block text-primary underline">{item.heading}</Link>)}
        <Link to="/blogg" className="block text-primary underline">Guider om personalliggare, schema och arbetad tid</Link>
      </nav>
    </main>
    <LoggenFooter />
  </div>;
}