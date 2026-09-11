import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, X, ArrowRight } from "lucide-react";
import { LANGUAGES } from "@/lib/checkin-i18n";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { SwedishCityTicker } from "@/components/SwedishCityTicker";
import heroQrCheckin from "@/assets/hero-qr-checkin.webp";

const SITE_ORIGIN = "https://byggliggaren.com";

export const Route = createFileRoute("/pris")({
  head: () => ({
    meta: [
      { title: "Pris och paketering – 299 kr/mån per projekt | Byggliggaren" },
      {
        name: "description",
        content:
          "Transparent prissättning för elektronisk personalliggare: 299 kr/mån (exkl. moms) per aktivt projekt. Allt ingår – obegränsat antal personer, QR-incheckning, automatisk utcheckning, export och integrationer mot löne- och fakturasystem. Ingen uppstartsavgift, ingen bindningstid.",
      },
      { property: "og:title", content: "Pris och paketering – 299 kr/mån per projekt" },
      {
        property: "og:description",
        content:
          "Ett pris, allt ingår. 299 kr/mån exkl. moms per aktivt projekt. QR-incheckning, automatisk utcheckning, export och integrationer mot löne- och fakturasystem ingår.",
      },
      { property: "og:url", content: "https://byggliggaren.com/pris" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE_ORIGIN}${heroQrCheckin}` },
      { property: "og:image:alt", content: "Byggarbetare checkar in på byggarbetsplats via QR-kod med Byggliggaren" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Pris och paketering – Byggliggaren" },
      {
        name: "twitter:description",
        content: "299 kr/mån exkl. moms per aktivt projekt. Allt ingår, ingen bindningstid.",
      },
      { name: "twitter:image", content: `${SITE_ORIGIN}${heroQrCheckin}` },
    ],
    links: [
      { rel: "canonical", href: "https://byggliggaren.com/pris" },
      { rel: "preload", as: "image", href: heroQrCheckin },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Pris", item: "https://byggliggaren.com/pris" },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: "Byggliggaren – elektronisk personalliggare",
          image: `${SITE_ORIGIN}${heroQrCheckin}`,
          description:
            "Elektronisk personalliggare för byggarbetsplatser. QR-incheckning i mobilen, automatisk utcheckning, app och webb, export till CSV, PDF och Skatteverkets XML-format samt integrationer mot löne- och fakturasystem.",
          brand: { "@type": "Brand", name: "Byggliggaren" },
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: "5",
            bestRating: "5",
            reviewCount: "1",
          },
          review: {
            "@type": "Review",
            reviewRating: {
              "@type": "Rating",
              ratingValue: "5",
              bestRating: "5",
            },
            author: { "@type": "Person", name: "Marcus Ahlin" },
            publisher: { "@type": "Organization", name: "Google" },
            reviewBody:
              "Smidigt! Tar bort admin, också bra med flera språk",
          },

          offers: {
            "@type": "Offer",
            price: "299",
            priceCurrency: "SEK",
            availability: "https://schema.org/InStock",
            url: "https://byggliggaren.com/pris",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: "299",
              priceCurrency: "SEK",
              valueAddedTaxIncluded: false,
              billingIncrement: 1,
              unitText: "aktivt projekt per månad",
            },
            hasMerchantReturnPolicy: {
              "@type": "MerchantReturnPolicy",
              applicableCountry: "SE",
              returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
              merchantReturnLink: "https://byggliggaren.com/terms",
              description:
                "Digital tjänst utan bindningstid. Du kan avaktivera projektet när som helst och betalningen upphör – redan påbörjad månad återbetalas inte.",
            },
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: {
                "@type": "MonetaryAmount",
                value: "0",
                currency: "SEK",
              },
              shippingDestination: {
                "@type": "DefinedRegion",
                addressCountry: "SE",
              },
              deliveryTime: {
                "@type": "ShippingDeliveryTime",
                handlingTime: {
                  "@type": "QuantitativeValue",
                  minValue: 0,
                  maxValue: 0,
                  unitCode: "DAY",
                },
                transitTime: {
                  "@type": "QuantitativeValue",
                  minValue: 0,
                  maxValue: 0,
                  unitCode: "DAY",
                },
              },
            },
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Vad kostar Byggliggaren?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "299 kr per månad exklusive moms (373,75 kr inkl. moms) per aktivt byggprojekt. Obegränsat antal personer, företag och underentreprenörer ingår.",
              },
            },
            {
              "@type": "Question",
              name: "Finns det någon uppstartsavgift eller bindningstid?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej. Ingen uppstartsavgift, ingen licenskostnad per användare och ingen bindningstid. Du betalar bara för de månader projektet är aktivt och kan avaktivera när som helst.",
              },
            },
            {
              "@type": "Question",
              name: "Kostar det extra att lägga till underentreprenörer eller fler arbetare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej. Priset är per projekt, inte per person. Du kan lägga till hur många företag och arbetare du vill utan extra kostnad.",
              },
            },
            {
              "@type": "Question",
              name: "Kostar appen extra?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej, appen ingår kostnadsfritt i priset och tjänsten fungerar också direkt i webbläsaren utan installation.",
              },
            },
            {
              "@type": "Question",
              name: "Vad händer när projektet är klart?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Du avaktiverar projektet och betalningen upphör. Liggaren och alla incheckningar sparas i två år enligt lagkravet och kan exporteras när som helst.",
              },
            },
            {
              "@type": "Question",
              name: "Hur fungerar automatisk utcheckning?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggliggaren har en inbyggd säkerhetskontroll som ser till att glömda incheckningar inte ligger kvar över natten. Du ställer själv in rutiner per veckodag så att närvaroliggaren alltid speglar verkligheten.",
              },
            },
            {
              "@type": "Question",
              name: "Kan Byggliggaren integreras med löne- eller fakturasystem?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja. Byggliggaren har färdiga kopplingar mot populära löne- och fakturasystem. Arbetade timmar och underlag kan överföras så att du slipper mata in dem manuellt. Fler integrationer läggs löpande till.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: PrisPage,
});

function PrisPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 md:py-14 space-y-10 md:space-y-16">

          {/* Hero + pris i två spalter */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 md:items-start">
            {/* Vänster: rubrik, intro, bild */}
            <div className="min-w-0">
              <h1 className="text-2xl md:text-4xl font-semibold tracking-tight leading-tight">
                Pris och paketering
              </h1>
              <p className="mt-4 text-base md:text-lg leading-relaxed text-muted-foreground">
                Ett paket, ett pris. Du betalar 299 kr per månad och aktivt byggprojekt (exkl. moms) –
                allt som behövs för att uppfylla Skatteverkets krav ingår. Inga uppstartsavgifter,
                inga licenser per användare och ingen bindningstid.
              </p>
              <figure className="relative mt-6">
                <img
                  src={heroQrCheckin}
                  alt="Byggarbetare checkar in på byggarbetsplats via QR-kod med Byggliggaren"
                  width={800}
                  height={600}
                  loading="eager"
                  className="w-full rounded-2xl border border-border object-cover"
                />
                <div className="absolute bottom-2 right-2 flex flex-col items-end gap-1 bg-background/90 backdrop-blur-sm border border-border rounded-lg px-3 py-2 shadow-lg z-10">
                  <ProjectCounter label="pågående projekt" />
                  <SwedishCityTicker />
                </div>
                <figcaption className="sr-only">
                  QR-incheckning med Byggliggaren på en byggarbetsplats
                </figcaption>
              </figure>
            </div>

            {/* Höger: priskort + recension */}
            <div className="min-w-0 space-y-6 md:mt-0">
              <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-6">
                <div className="text-sm font-semibold text-primary">Byggliggaren Komplett</div>
                <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 min-w-0">
                  <span className="text-3xl md:text-4xl font-bold tracking-tight">299 kr</span>
                  <span className="text-sm text-muted-foreground">/mån</span>
                </div>
                <div className="mt-1 text-sm text-muted-foreground break-words [text-wrap:pretty]">
                  per aktivt projekt · exkl. moms (373,75 kr inkl. moms)
                </div>
                <ul className="mt-5 space-y-2">
                  <Row text="Obegränsat antal personer" />
                  <Row text="Obegränsat antal företag och underentreprenörer" />
                  <Row text="App och webb – ingen installation krävs" />
                  <Row text="Export till CSV, PDF och Skatteverkets XML" />
                  <Row text="Integration mot Fortnox – bokföring, fakturering och lön" />
                  <Row text="Valfri platsloggning vid incheckning" />
                  <Row text="Molnlagring i 2 år enligt lagkravet" />
                  <Row text="Support via e-post" />
                </ul>
                <div className="mt-6">
                  <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Månadsvis debitering så länge projektet är aktivt. Avaktivera när du vill.
                </p>
              </div>

              <div className="rounded-2xl border bg-card p-5">
                <div className="flex items-center gap-2">
                  <span className="text-accent text-lg leading-none" aria-hidden="true">★★★★★</span>
                  <span className="text-sm font-semibold">5,0 av 5</span>
                  <span className="text-sm text-muted-foreground">· 1 recension på Google</span>
                </div>
                <blockquote className="mt-3 text-base">
                  &rdquo;Smidigt! Tar bort admin, också bra med flera språk&rdquo;
                </blockquote>
                <div className="mt-2 text-sm text-muted-foreground">Marcus Ahlin, Google-recension</div>
                <a
                  href="https://www.google.se/search?ibp=gwp;0,7&q=Byggliggaren.com&ludocid=8022238724288866023&lsig=AB86z5W-7vC8gdJryPEYSfPf13_i#lkt=LocalPoiReviews"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-sm font-medium text-primary underline"
                >
                  Läs och skriv recensioner på Google
                </a>
              </div>
            </div>
          </div>

          {/* Det här ingår i priset */}
          <section>
            <h2 className="text-lg md:text-xl font-semibold">Det här ingår i priset</h2>
            <p className="mt-2 text-muted-foreground max-w-2xl">
              Ingen funktionsuppdelning i brons, silver och guld. Alla kunder får samma kompletta
              tjänst från första dagen.
            </p>
            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card title="QR-incheckning i mobilen">
                Arbetarna skannar QR-koden på plats och checkar in på några sekunder. Ingen app-
                installation, ingen kortläsare och inget kortsystem behövs.
              </Card>
              <Card title="Obegränsat antal personer">
                Lägg till hela arbetslaget och alla underentreprenörer utan extra licenskostnad.
                Team kan återanvändas mellan projekt.
              </Card>
              <Card title="Möter Skatteverkets krav">
                Liggaren innehåller de uppgifter lagen kräver och kan visas direkt vid kontrollbesök.
              </Card>
              <Card title="Export och rapporter">
                CSV för lön och uppföljning, PDF för dokumentation och XML i Skatteverkets format.
              </Card>
              <Card title="Automatisk utcheckning">
                En inbyggd säkerhetskontroll ser till att glömda inloggningar inte ligger kvar över
                natten. Du sätter själv reglerna per veckodag så att närvaroliggaren alltid speglar
                verkligheten.
              </Card>
              <Card title="Kvitto och faktura varje månad">
                Kvitto skapas automatiskt vid varje debitering och finns samlat i ditt konto.
              </Card>
              <Card title="Integrationer mot löne- och fakturasystem">
                Färdiga kopplingar mot populära system. Arbetade timmar och underlag kan överföras
                utan manuell dubbelarbete. Fler integrationer läggs löpande till.
              </Card>
              <Card title={`${LANGUAGES.length} språk i app och webb`}>
                Arbetarna checkar in på sitt eget språk. Polska, litauiska, tyska, engelska,
                ukrainska och många fler ingår utan extra kostnad.
              </Card>
              <Card title="Valfri platsloggning vid incheckning">
                Som projektägare kan du aktivera platsloggning så att arbetarens position sparas
                vid incheckning. Positionen visas i historiken utan att blockera inloggningen.
              </Card>
            </div>
          </section>

          {/* Ej inkluderat + jämförelse sida vid sida */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 md:items-start">
            <section>
              <h2 className="text-lg md:text-xl font-semibold">Det här betalar du aldrig för</h2>
              <div className="mt-6 grid sm:grid-cols-2 gap-3">
                <NoRow text="Uppstarts- eller installationsavgift" />
                <NoRow text="Licens per användare eller arbetare" />
                <NoRow text="Bindningstid eller årsavtal" />
                <NoRow text="Avgift för appen – den ingår" />
                <NoRow text="Hårdvara, kortläsare eller ID06-kort" />
                <NoRow text="Extra kostnad för export till Skatteverket" />
              </div>
            </section>

            <section>
              <h2 className="text-lg md:text-xl font-semibold">Så skiljer sig prismodellen</h2>
              <div className="mt-6 overflow-hidden rounded-xl border border-border">
                <table className="w-full table-fixed text-sm [&_td]:break-words [&_td]:p-2 [&_th]:p-2 sm:[&_td]:p-3 sm:[&_th]:p-3">
                  <thead className="bg-surface text-left">
                    <tr>
                      <th className="p-3 font-semibold">&nbsp;</th>
                      <th className="p-3 font-semibold">Byggliggaren</th>
                      <th className="p-3 font-semibold text-muted-foreground">Typisk aktör</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    <CompareRow label="Prismodell" ours="299 kr/mån per aktivt projekt" theirs="Grundabonnemang + tillägg" />
                    <CompareRow label="Uppstartsavgift" ours="0 kr" theirs="Vanligt förekommande" />
                    <CompareRow label="Bindningstid" ours="Ingen" theirs="Ofta 12 månader" />
                    <CompareRow label="Antal personer" ours="Obegränsat" theirs="Ofta stafflat pris" />
                    <CompareRow label="Hårdvara" ours="Behövs inte" theirs="Läsare/terminal vanligt" />
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Jämförelsen beskriver vanliga upplägg i branschen. Kontrollera alltid aktuella villkor
                hos respektive leverantör. Se även vår{" "}
                <Link to="/jamfor" className="text-primary hover:underline">
                  detaljerade jämförelse
                </Link>
                .
              </p>
            </section>
          </div>

          {/* FAQ i två spalter */}
          <section>
            <h2 className="text-lg md:text-xl font-semibold">Vanliga frågor om priset</h2>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <Faq q="Vad kostar Byggliggaren?">
                299 kr per månad exklusive moms (373,75 kr inkl. moms) per aktivt byggprojekt.
                Obegränsat antal personer, företag och underentreprenörer ingår.
              </Faq>
              <Faq q="Finns det någon uppstartsavgift eller bindningstid?">
                Nej. Ingen uppstartsavgift, ingen licenskostnad per användare och ingen bindningstid.
                Du betalar bara för de månader projektet är aktivt.
              </Faq>
              <Faq q="Kostar det extra med fler arbetare eller underentreprenörer?">
                Nej. Priset är per projekt, inte per person. Lägg till hur många företag och arbetare
                du vill.
              </Faq>
              <Faq q="Kostar appen extra?">
                Nej, appen ingår kostnadsfritt och tjänsten fungerar även direkt i webbläsaren.
              </Faq>
              <Faq q="Vad händer när projektet är klart?">
                Du avaktiverar projektet och debiteringen upphör. Liggaren sparas i två år enligt
                lagkravet och kan exporteras när som helst.
              </Faq>
              <Faq q="Hur fungerar automatisk utcheckning?">
                Byggliggaren har en inbyggd säkerhetskontroll som ser till att glömda inloggningar inte
                ligger kvar över natten. Du ställer själv in rutiner per veckodag så att närvaron alltid
                speglar verkligheten.
              </Faq>
              <Faq q="Kan Byggliggaren integreras med löne- eller fakturasystem?">
                Ja. Vi har färdiga kopplingar mot populära löne- och fakturasystem. Arbetade timmar och
                underlag kan överföras så att du slipper mata in dem manuellt. Fler integrationer
                läggs löpande till.
              </Faq>
              <Faq q="Vad är platsloggning och kostar det extra?">
                Platsloggning är en valfri funktion där arbetarens geografiska position sparas vid
                incheckning. Positionen visas i projekthistoriken utan att blockera inloggningen.
                Funktionen ingår i priset och kan slås på eller av per projekt.
              </Faq>
            </div>
          </section>

          {/* CTA */}
          <div className="p-6 rounded-xl border border-border bg-card">
            <h2 className="text-lg md:text-xl font-semibold">Igång på fem minuter</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa projektet, skriv ut QR-koden och låt arbetarna checka in. 299 kr/mån exkl. moms
              per aktivt projekt.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90"
              >
                Starta ett projekt
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
                Se Skatteverkets krav →
              </Link>
            </div>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Row({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-accent text-brand-accent-foreground">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
      <span>{text}</span>
    </li>
  );
}

function NoRow({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 text-sm rounded-lg border border-border bg-card p-3">
      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <X className="h-3 w-3" />
      </span>
      <span className="text-muted-foreground">{text}</span>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-xl bg-card p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-accent text-brand-accent-foreground">
          <Check className="h-4 w-4" strokeWidth={3} />
        </span>
        <div>
          <h3 className="font-semibold text-foreground text-sm">{title}</h3>
          <p className="mt-1.5 text-sm text-muted-foreground leading-snug">{children}</p>
        </div>
      </div>
    </div>
  );
}


function CompareRow({ label, ours, theirs }: { label: string; ours: string; theirs: string }) {
  return (
    <tr>
      <td className="p-3 font-medium">{label}</td>
      <td className="p-3">{ours}</td>
      <td className="p-3 text-muted-foreground">{theirs}</td>
    </tr>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h3 className="font-semibold">{q}</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
