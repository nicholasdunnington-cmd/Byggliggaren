import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CtaPill } from "@/components/CtaPill";

const INDUSTRIES = [
  {
    to: "/personalliggare-for/restaurang",
    title: "Personalliggare för restaurang, café & bar",
    text: "Restaurang, café, bar, pizzeria och catering med extrapersonal vid rusning – incheckning på platta eller mobil vid personalingången.",
  },
  {
    to: "/personalliggare-for/frisor",
    title: "Personalliggare för frisör",
    text: "Salong och skönhetsvård där stolshyrare, deltid och praktikanter måste kunna redovisas vid en kontroll.",
  },
  {
    to: "/personalliggare-for/fordonsservice",
    title: "Personalliggare för fordonsservice",
    text: "Bilverkstad, däckhotell och rekond med säsongstoppar och inhyrda mekaniker på flera portar.",
  },
  {
    to: "/personalliggare-for/livsmedelsgrossist",
    title: "Personalliggare för livsmedelsgrossist",
    text: "Lager, terminal och partihandel med skiftgång, bemanningspersonal och flera arbetsställen.",
  },
  {
    to: "/personalliggare-for/tvatteri",
    title: "Personalliggare för tvätteri",
    text: "Industritvätt och kemtvätt med deltidspersonal fördelad över flera anläggningar och inlämningsställen.",
  },
];

export const Route = createFileRoute("/personalliggare-for/")({
  head: () => ({
    meta: [
      { title: "Personalliggare för fler branscher | Byggliggaren" },
      {
        name: "description",
        content:
          "Personalliggare för restaurang, frisör, fordonsservice, livsmedelsgrossist och tvätteri. Digital in- och utcheckning som möter Skatteverkets krav.",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Personalliggare för fler branscher – Byggliggaren" },
      {
        property: "og:description",
        content:
          "Samma beprövade personalliggare som i byggbranschen, anpassad för restaurang, frisör, fordonsservice, livsmedelsgrossist och tvätteri.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-for" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-for" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Hem", item: "https://byggliggaren.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Personalliggare för fler branscher",
              item: "https://byggliggaren.com/personalliggare-for",
            },
          ],
        }),
      },
    ],
  }),
  component: IndustryHubPage,
});

function IndustryHubPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <Breadcrumbs items={[{ label: "Hem", to: "/" }, { label: "Personalliggare för fler branscher" }]} />

          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            Fler branscher vi stödjer
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare för fler branscher
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggaren startade i byggbranschen och är byggt för dess krav på personalliggare. Kravet på
            personalliggare gäller även restaurang, frisör- och skönhetsvård, fordonsservice, livsmedels- och
            tobaksgrossist samt tvätteri – och samma beprövade system fungerar lika bra där.
          </p>

          <div className="mt-6">
            <CtaPill to="/login">Kom igång – 299 kr/mån exkl. moms</CtaPill>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 gap-4">
            {INDUSTRIES.map((i) => (
              <Link
                key={i.to}
                to={i.to}
                className="group border border-border rounded-lg bg-card p-4 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-center gap-2 font-semibold text-foreground text-sm">
                  {i.title}
                  <ArrowRight className="h-3.5 w-3.5 text-primary opacity-70 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="mt-2 text-base text-muted-foreground leading-snug">{i.text}</p>
              </Link>
            ))}
          </div>

          <h2 className="text-2xl font-semibold mt-12">Samma liggare, olika vardag</h2>
          <p className="mt-3 text-muted-foreground">
            Oavsett bransch handlar det om samma sak: personalen ska registreras när de börjar och slutar
            arbeta, uppgifterna ska finnas tillgängliga i verksamhetslokalen och kunna visas direkt vid ett
            oanmält kontrollbesök. Byggliggaren löser det med digital in- och utcheckning via QR-kod, en
            realtidsvy över vilka som är på plats och export av liggaren när Skatteverket frågar.
          </p>
          <p className="mt-3 text-muted-foreground">
            Se hela prisbilden på{" "}
            <Link to="/pris" className="text-primary underline underline-offset-2 hover:opacity-80">
              prissidan
            </Link>{" "}
            eller läs mer{" "}
            <Link to="/om-oss" className="text-primary underline underline-offset-2 hover:opacity-80">
              om oss
            </Link>
            . Vill du veta exakt vilka branscher som omfattas av lagkravet? Läs vår
            fulla lista:{" "}
            <Link
              to="/blogg/$slug"
              params={{ slug: "vilka-branscher-har-lagkrav-pa-personalliggare-2026" }}
              className="text-primary underline underline-offset-2 hover:opacity-80"
            >
              Vilka branscher har lagkrav på personalliggare 2026
            </Link>
            .
          </p>

        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
