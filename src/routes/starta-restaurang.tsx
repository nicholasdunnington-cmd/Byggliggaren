import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLayout";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { requireRestaurantPage } from "@/lib/restaurant-page-access";
import { restaurantShareMeta } from "@/lib/restaurant-share";
import { STARTUP_GUIDE, STARTUP_GUIDE_SOURCES, STARTUP_GUIDE_UPDATED, STARTUP_GUIDE_URL, type StartupSource } from "@/lib/restaurant-startup-guide";

const g = STARTUP_GUIDE;
const ORG = { "@type": "Organization", name: "Restaurangboken", url: "https://restaurangboken.se/", legalName: "Valverick AB" };

export const Route = createFileRoute("/starta-restaurang")({
  beforeLoad: () => requireRestaurantPage(),
  loader: () => {
    if (typeof window === "undefined") {
      import("@/lib/indexnow-auto.server").then((m) => m.maybePingFreshPosts("personalloggen")).catch(() => {});
    }
    return null;
  },
  head: () => ({
    meta: [
      { title: g.title },
      { name: "description", content: g.description },
      { property: "og:title", content: g.title },
      { property: "og:description", content: g.description },
      { property: "og:type", content: "article" },
      { property: "og:url", content: STARTUP_GUIDE_URL },
      { property: "article:modified_time", content: STARTUP_GUIDE_UPDATED },
      { name: "twitter:card", content: "summary_large_image" },
      ...restaurantShareMeta,
    ],
    links: [{ rel: "canonical", href: STARTUP_GUIDE_URL }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({
        "@context": "https://schema.org", "@type": "Article", headline: g.heading, description: g.description,
        inLanguage: "sv-SE", datePublished: STARTUP_GUIDE_UPDATED, dateModified: STARTUP_GUIDE_UPDATED,
        author: ORG, publisher: ORG, mainEntityOfPage: STARTUP_GUIDE_URL,
        about: ["Starta restaurang", "Starta café", "Tillstånd restaurang", "Personalliggare restaurang", "Kassaregister"],
        citation: Object.values(STARTUP_GUIDE_SOURCES).map((s) => s.href),
      }) },
      { type: "application/ld+json", children: JSON.stringify({
        "@context": "https://schema.org", "@type": "HowTo", name: g.heading, inLanguage: "sv-SE",
        step: g.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.heading.replace(/^\d+\.\s*/, ""), text: s.text })),
      }) },
      { type: "application/ld+json", children: JSON.stringify({
        "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Restaurangboken", item: "https://restaurangboken.se/" },
          { "@type": "ListItem", position: 2, name: "Starta restaurang", item: STARTUP_GUIDE_URL },
        ],
      }) },
    ],
  }),
  component: StartRestaurantGuide,
});

function SourceLine({ source }: { source?: StartupSource }) {
  if (!source) return null;
  if (source === "personalliggare") return <SkatteverketSource topic="restaurant" />;
  const s = STARTUP_GUIDE_SOURCES[source];
  return <p className="mt-3 text-sm text-muted-foreground">Källa: <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{s.label}</a>.</p>;
}

function StartRestaurantGuide() {
  return <div className="theme-loggen min-h-screen bg-background text-foreground pb-10">
    <LoggenHeader />
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <nav aria-label="Brödsmulor" className="text-sm text-muted-foreground">
        <Link to="/" className="underline">Restaurangboken</Link> <span aria-hidden="true">/</span> Starta restaurang
      </nav>
      <h1 className="mt-5 text-3xl font-semibold leading-tight md:text-4xl">{g.heading}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Uppdaterad <time dateTime={STARTUP_GUIDE_UPDATED}>16 november 2026</time> · Restaurangboken, Valverick AB</p>

      <section aria-label="Kort svar" className="mt-6 rounded-2xl border border-primary/30 bg-primary/5 p-5">
        <p className="leading-relaxed">{g.shortAnswer}</p>
      </section>
      <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{g.intro}</p>

      <section className="mt-10">
        <h2 className="text-xl font-semibold md:text-2xl">Tillstånd och anmälningar i översikt</h2>
        <ul className="mt-4 space-y-3 md:hidden">
          {g.permits.map((p) => <li key={p.what} className="rounded-xl border border-border bg-card p-4 text-sm">
            <p className="font-semibold">{p.what}</p>
            <p className="mt-1 text-muted-foreground">{p.where}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-primary"><CalendarClock className="h-4 w-4" aria-hidden="true" />{p.when}</p>
          </li>)}
        </ul>
        <div className="mt-4 hidden overflow-hidden rounded-2xl border border-border md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60 text-foreground">
              <tr><th scope="col" className="p-3 font-semibold">Vad</th><th scope="col" className="p-3 font-semibold">Hos vem</th><th scope="col" className="p-3 font-semibold">När</th></tr>
            </thead>
            <tbody>
              {g.permits.map((p) => <tr key={p.what} className="border-t border-border align-top">
                <td className="p-3 font-medium">{p.what}</td><td className="p-3 text-muted-foreground">{p.where}</td><td className="p-3 text-muted-foreground">{p.when}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold md:text-2xl">Checklista steg för steg</h2>
        <ol className="mt-6 space-y-8">
          {g.steps.map((s) => <li key={s.heading} className="border-l-2 border-primary/40 pl-5">
            <h3 className="text-lg font-semibold">{s.heading}</h3>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-primary"><CalendarClock className="h-4 w-4" aria-hidden="true" />{s.when}</p>
            <p className="mt-3 leading-relaxed text-muted-foreground">{s.text}</p>
            <SourceLine source={"source" in s ? s.source : undefined} />
          </li>)}
        </ol>
      </section>

      <section className="mt-12 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-xl font-semibold">Personalliggare och schema klart innan första passet</h2>
        <ul className="mt-4 space-y-2 text-muted-foreground">
          {["Personalen checkar in med QR-kod i mobilen eller på en surfplatta", "Schema, arbetad tid och OB-underlag i samma tjänst", "Möter Skatteverkets krav på elektronisk personalliggare", "849 kr/mån exkl. moms för upp till tre verksamhetsställen, första månaden gratis"].map((t) =>
            <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />{t}</li>)}
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild size="lg" className="rounded-full"><Link to="/login">Prova gratis i 30 dagar <ArrowRight /></Link></Button>
          <Button asChild variant="outline" size="lg" className="rounded-full"><Link to="/personalliggare-restaurang">Läs om personalliggare</Link></Button>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold md:text-2xl">Vanliga frågor om att starta restaurang</h2>
        <div className="mt-4 space-y-3">
          {g.faq.map((f) => <details key={f.q} className="rounded-xl border border-border p-4 open:bg-muted/30">
            <summary className="cursor-pointer font-medium">{f.q}</summary>
            <p className="mt-3 leading-relaxed text-muted-foreground">{f.a}</p>
          </details>)}
        </div>
      </section>

      <section className="mt-12 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">Källor</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {Object.values(STARTUP_GUIDE_SOURCES).map((s) => <li key={s.href}><a href={s.href} target="_blank" rel="noopener noreferrer" className="text-primary underline">{s.label}</a></li>)}
        </ul>
        <SkatteverketSource topic="restaurant" />
      </section>

      <nav aria-label="Relaterade guider" className="mt-10 space-y-2 border-t border-border pt-6">
        <Link to="/blogg/$slug" params={{ slug: "kontrollavgift-personalliggare-restaurang" }} className="block text-primary underline">Kontrollavgift för personalliggare i restaurang</Link>
        <Link to="/blogg/$slug" params={{ slug: "vem-ska-in-i-personalliggaren-restaurang" }} className="block text-primary underline">Extrapersonal, provjobb och familj i personalliggaren</Link>
        <Link to="/schemalaggning-restaurang" className="block text-primary underline">Schemaläggning för restaurang och café</Link>
      </nav>
    </main>
    <LoggenFooter />
  </div>;
}
