import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Mail, Zap, ShieldCheck, Wallet, Languages } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import omOssHero from "@/assets/personalliggare-utan-krangel-hero.webp";
import omOssHeroAsset from "@/assets/personalliggare-utan-krangel-hero.png.asset.json";
import { useEffect, useState } from "react";
import { getSiteBrand, readPreviewSite } from "@/lib/site-brand";
import { PizzaOmOss } from "@/components/pizza/PizzaPages";
import { pizzaOmOssHead } from "@/lib/pizza-pages-head";
import { LoggenOmOss } from "@/components/personalloggen/LoggenPages";
import { loggenOmOssHead } from "@/lib/personalloggen-pages-head";

export const Route = createFileRoute("/om-oss")({
  loader: () => ({ brand: getSiteBrand() }),
  head: ({ loaderData }) => loaderData?.brand === "personalloggen" ? loggenOmOssHead : loaderData?.brand === "pizza" ? pizzaOmOssHead : ({
    meta: [
      { title: "Om Byggliggaren – personalliggare för byggarbetsplatser" },
      { name: "description", content: "Byggliggaren är en svensk personalliggare byggd för små och medelstora byggprojekt. Igång på fem minuter, 299 kr/mån per projekt exkl. moms, webb och app ingår." },
      { property: "og:title", content: "Om Byggliggaren – personalliggare utan krångel" },
      { property: "og:description", content: "Vi bygger personalliggaren för dem som faktiskt står på bygget. Enkel, snabb och prisvärd – webb och app ingår." },
      { property: "og:url", content: "https://byggliggaren.com/om-oss" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `https://byggliggaren.com${omOssHeroAsset.url}` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `https://byggliggaren.com${omOssHeroAsset.url}` },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/om-oss" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          "@id": "https://byggliggaren.com/#organization",
          name: "Byggliggaren",
          legalName: "Valverick AB",
          alternateName: "Valverick AB",
          url: "https://byggliggaren.com",
          email: "info@byggliggaren.com",
          identifier: { "@type": "PropertyValue", propertyID: "Organisationsnummer", value: "559573-1869" },
          address: { "@type": "PostalAddress", addressLocality: "Stockholm", addressCountry: "SE" },
          description: "Svensk molnbaserad personalliggare för små och medelstora byggprojekt.",
        }),
      },
    ],
  }),

  component: OmOssPage,
});

function OmOssPage() {
  const { brand } = Route.useLoaderData();
  const [previewSite, setPreviewSite] = useState<string | null>(null);
  useEffect(() => {
    setPreviewSite(readPreviewSite());
  }, []);
  const effective = previewSite ?? brand;
  if (effective === "personalloggen") return <LoggenOmOss />;
  if (effective === "pizza") return <PizzaOmOss />;
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <MarketingHeader maxWidth="max-w-4xl" />

      <main className="mx-auto max-w-4xl px-4 py-8 md:py-12">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" /> Tillbaka
        </Link>

        <div className="grid md:grid-cols-2 gap-8 md:gap-10 items-center">
          <div>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight leading-tight">
              Personalliggare utan krångel
            </h1>
            <p className="mt-4 text-[15px] md:text-base leading-relaxed text-muted-foreground">
              Vi bygger personalliggaren för dem som faktiskt står på bygget. Inte för konsulter,
              inte för storbyggare med egna IT-avdelningar – utan för snickerifirmor, plåtslagare,
              markentreprenörer och alla andra som ska uppfylla Skatteverkets krav utan att lägga
              en halv arbetsdag på administration.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
              <Link to="/pris" className="text-sm font-medium text-primary hover:underline">
                Se vad det kostar →
              </Link>
            </div>
            <div className="mt-4">
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border border-border bg-surface">
            <img
              src={omOssHero}
              alt="Byggarbetare visar Byggliggaren-appen med QR-incheckning på byggarbetsplats"
              title="Personalliggare utan krångel – Byggliggaren i app och webbläsare"
              width={1024}
              height={1024}
              loading="eager"
              decoding="async"
              className="w-full h-auto"
            />
          </div>
        </div>

        <section className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat icon={<Zap className="h-5 w-5" />} title="Fem minuter">
            Skapa projekt, skriv ut QR-koden, kör. Inga onboarding-möten.
          </Stat>
          <Stat icon={<ShieldCheck className="h-5 w-5" />} title="Möter kraven">
            Strukturerad data och export i Skatteverkets format vid kontroll.
          </Stat>
          <Stat icon={<Wallet className="h-5 w-5" />} title="299 kr/mån">
            Per aktivt projekt, exkl. moms. Ingen bindningstid.
          </Stat>
          <Stat icon={<Languages className="h-5 w-5" />} title="22 språk">
            Polska, litauiska, tyska, engelska, ukrainska med flera.
          </Stat>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">Så tänker vi</h2>
          <ul className="mt-5 space-y-4">
            <Bullet title="Fem sekunder på bygget">
              En arbetare ska kunna checka in utan att fundera – skanna QR-koden i mobilen, klart.
              Ingen app-installation krävs, men appen ingår kostnadsfritt för den som vill ha den.
            </Bullet>
            <Bullet title="Uppsatt på lunchen">
              En platschef ska kunna lägga upp projektet, bjuda in företag och skriva ut QR-koden
              innan kaffet hunnit kallna.
            </Bullet>
            <Bullet title="Kontroll utan inloggning">
              Kommer Skatteverket på besök ska liggaren kunna visas direkt på plats, utan att någon
              behöver leta efter lösenord.
            </Bullet>
            <Bullet title="Ett pris, inga överraskningar">
              299 kr per månad och aktivt projekt (exkl. moms). Obegränsat antal personer och
              företag. Pausa när projektet är klart, starta igen när nästa drar igång.
            </Bullet>
          </ul>
        </section>

        <section className="mt-14 grid md:grid-cols-2 gap-8 md:gap-10">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Varför vi byggde Byggliggaren</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
              Många mindre byggföretag behöver en personalliggare för att följa lagen, men inte ett
              stort verksamhetssystem med kortläsare, långa avtal och utbildningsprojekt. Vi såg ett
              behov av ett enklare alternativ: en tjänst som går att starta när ett bygge börjar och
              pausa när det är klart. Därför utgår Byggliggaren från projektet, QR-skylten och den
              dagliga incheckningen i mobilen.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Enkelhet med tydliga krav</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
              Enkelhet betyder inte att viktig information tas bort. Personer och företag ska kunna
              registreras korrekt, den som ansvarar för arbetsplatsen ska se aktuell närvaro och
              historiken ska kunna lämnas till Skatteverket. Vårt mål är att varje moment ska vara
              begripligt även för den som sällan arbetar i administrativa system.
            </p>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">Byggd för arbetsplatsens vardag</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            En byggarbetsplats förändras snabbt. Nya underentreprenörer kommer in, arbetslag byts och
            flera språk används under samma dag. Därför fungerar incheckningen på fler än 20 språk,
            antalet personer är obegränsat och projektet kan hanteras i både app och webbläsare.
            Fortnox- och Bokio-kopplingar kan föra arbetade timmar vidare, medan telefonbok och
            dokumenttillägg hjälper projektet att samla mer av det som behövs på plats. Vi fortsätter
            att utveckla tjänsten utifrån samma princip: mindre administration och tydligare kontroll
            för de företag som faktiskt utför arbetet.
          </p>
        </section>

        <section className="mt-14 rounded-2xl border border-border bg-surface p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-semibold tracking-tight">Vilka vi är</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Byggliggaren drivs av Valverick AB i Sverige. Vi är ett litet team som bygger, svarar i
            supporten och pratar direkt med kunderna – hör av dig, du får svar av någon som kan
            produkten.
          </p>
          <div className="mt-6 space-y-1.5 text-[15px] text-muted-foreground">
            <p className="font-medium text-foreground">Valverick AB</p>
            <p>Org.nr 559573-1869</p>
            <a href="mailto:info@byggliggaren.com" className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
              <Mail className="h-4 w-4" />
              info@byggliggaren.com
            </a>
          </div>
          <div className="mt-6">
            <CtaPill to="/login">Kom igång nu</CtaPill>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Stat({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-brand-accent">{icon}</div>
      <div className="mt-2 font-medium text-foreground">{title}</div>
      <p className="mt-1 text-base text-muted-foreground leading-relaxed">{children}</p>
    </div>
  );
}

function Bullet({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <MarketingCheck />
      <span>
        <span className="font-medium text-foreground">{title}. </span>
        <span className="text-[15px] text-muted-foreground leading-relaxed">{children}</span>
      </span>
    </li>
  );
}
