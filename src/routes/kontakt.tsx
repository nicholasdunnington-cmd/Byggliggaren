import { createFileRoute, Link } from "@tanstack/react-router";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLanding";
import { restaurantShareMeta } from "@/lib/restaurant-share";
import { requireRestaurantPage } from "@/lib/restaurant-page-access";
import { Button } from "@/components/ui/button";
import { Mail } from "lucide-react";
export const Route = createFileRoute("/kontakt")({
  beforeLoad: () => requireRestaurantPage(),
  head: () => ({ meta: [
    { title: "Kontakt och support | Restaurangboken" },
    { name: "description", content: "Kontakta Restaurangboken om schema, stämpelklocka, personalliggare eller abonnemang. Tjänsten drivs av Valverick AB. Mejla info@restaurangboken.se." },
    { property: "og:title", content: "Kontakt och support | Restaurangboken" },
    { property: "og:description", content: "Frågor om Restaurangboken? Kontakta Valverick AB på info@restaurangboken.se." },
    { property: "og:type", content: "website" }, { property: "og:url", content: "https://restaurangboken.se/kontakt" },
    { name: "twitter:card", content: "summary_large_image" }, ...restaurantShareMeta,
  ], links: [{ rel: "canonical", href: "https://restaurangboken.se/kontakt" }] }),
  component: ContactPage,
});
function ContactPage() {
  return <div className="theme-loggen min-h-screen bg-background text-foreground pb-10"><LoggenHeader />
    <main className="mx-auto max-w-3xl px-4 py-8 space-y-8">
      <h1 className="text-3xl font-semibold md:text-4xl">Kontakta Restaurangboken</h1>
      <p className="text-lg text-muted-foreground">Har du frågor om verksamheten, personalens tider eller ditt abonnemang? Skriv till oss.</p>
      <Button asChild size="lg"><a href="mailto:info@restaurangboken.se"><Mail />Mejla oss</a></Button>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Support för din verksamhet</h2><p className="text-muted-foreground leading-relaxed">Beskriv vad du behöver hjälp med och ange verksamhetens namn. Gäller frågan ett pass eller en tidrapport kan du ange vilken dag det gäller. Skicka inte lösenord, kortuppgifter eller personalens personnummer i mejlet. Vi behöver inte sådana uppgifter för att förstå din första fråga.</p></section>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Företaget bakom tjänsten</h2><p>Valverick AB · Org.nr 559573-1869<br />Stockholm, Sverige<br /><a className="text-primary underline" href="mailto:info@restaurangboken.se">info@restaurangboken.se</a></p><Link to="/om-oss" className="block text-primary underline">Läs om Restaurangboken</Link></section>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Frågor om regler och personuppgifter</h2><p className="text-muted-foreground leading-relaxed">Vi hjälper till med tjänsten och hur du använder den. För en bedömning av om just din verksamhet omfattas av ett lagkrav eller ett undantag ska du kontakta Skatteverket. Information om hantering av personuppgifter och användning av tjänsten finns nedan.</p><Link to="/gdpr" className="block text-primary underline">GDPR och personuppgifter</Link><Link to="/terms" className="block text-primary underline">Användarvillkor</Link></section>
    </main><LoggenFooter /></div>;
}