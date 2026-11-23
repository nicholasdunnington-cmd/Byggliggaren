import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoggenHeader, LoggenFooter } from "./LoggenLanding";
import { RESTAURANT_TOPICS, type RestaurantTopic, type RestaurantTopicSection } from "@/lib/restaurant-topics";
import { restaurantShareMeta } from "@/lib/restaurant-share";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { InstallAppButton } from "@/components/InstallAppButton";

export function restaurantTopicHead(topic: RestaurantTopic) {
  const page = RESTAURANT_TOPICS[topic];
  const url = `https://restaurangboken.se${page.path}`;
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
    }) }],
  };
}

export function RestaurantTopicPage({ topic }: { topic: RestaurantTopic }) {
  const page = RESTAURANT_TOPICS[topic];
  const sections: RestaurantTopicSection[] = page.sections;
  return <div className="theme-loggen min-h-screen bg-background text-foreground pb-10">
    <LoggenHeader />
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <Link to="/" className="text-sm text-muted-foreground underline">Restaurangboken</Link>
      <h1 className="mt-5 text-3xl font-semibold leading-tight md:text-4xl">{page.heading}</h1>
      <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{page.intro}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild size="lg"><Link to="/login">Kom igång <ArrowRight /></Link></Button>
        <Button asChild variant="outline" size="lg"><Link to="/pris">Se pris och vad som ingår</Link></Button>
      </div>
      {topic === "app" ? <div className="mt-4"><InstallAppButton variant="outline" label="Installera appen – gratis" /></div> : null}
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
      <p className="mt-9 border-t border-border pt-5 text-sm text-muted-foreground">Avsändare: Restaurangboken, Valverick AB. <Link to="/om-oss" className="underline text-primary">Om oss</Link> · <Link to="/kontakt" className="underline text-primary">Kontakt</Link></p>
      <nav aria-label="Relaterade ämnen" className="mt-8 space-y-3">
        {Object.entries(RESTAURANT_TOPICS).filter(([key]) => key !== topic).map(([key, item]) => <Link key={key} to={item.path} className="block text-primary underline">{item.heading}</Link>)}
        <Link to="/blogg" className="block text-primary underline">Guider om personalliggare, schema och arbetad tid</Link>
      </nav>
    </main>
    <LoggenFooter />
  </div>;
}