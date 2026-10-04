import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import heroImage from "@/assets/personalliggare-utan-krangel.png.asset.json";
import heroImageOptimized from "@/assets/personalliggare-utan-krangel.webp";

const HERO_IMAGE_URL = `https://byggliggaren.com${heroImage.url}`;


export const Route = createFileRoute("/personalliggare")({
  head: () => ({
    meta: [
      { title: "Personalliggare – regler och elektronisk lösning" },
      {
        name: "description",
        content:
          "Lär dig vad en personalliggare är, när den krävs och vilka regler som gäller. Läs om elektronisk personalliggare och byggbranschens krav.",
      },
      { property: "og:title", content: "Personalliggare – elektronisk personalliggare för byggbranschen" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare som uppfyller Skatteverkets krav. Den smidiga personalliggaren – i webbläsare eller app. App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren. Bara skanna QR-koden.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare" },
      { property: "og:type", content: "article" },
      { property: "og:image", content: HERO_IMAGE_URL },
      { property: "og:image:alt", content: "Personalliggare utan krångel – Byggliggaren app och webb för QR-incheckning på byggarbetsplats" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: HERO_IMAGE_URL },
    ],

    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Personalliggare", item: "https://byggliggaren.com/personalliggare" },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ImageObject",
          contentUrl: HERO_IMAGE_URL,
          url: HERO_IMAGE_URL,
          name: "Personalliggare utan krångel – Byggliggaren",
          caption:
            "Elektronisk personalliggare för byggbranschen – QR-incheckning i mobil och webbläsare, uppfyller Skatteverkets krav.",
          description:
            "Byggarbetare med Byggliggaren-appen: personalliggare med QR-kod för incheckning på byggarbetsplats.",
          creditText: "Byggliggaren",
          creator: { "@type": "Organization", name: "Byggliggaren" },
          copyrightNotice: "© Byggliggaren",
          license: "https://byggliggaren.com/terms",
          acquireLicensePage: "https://byggliggaren.com/om-oss",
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
              name: "Vad är personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "En personalliggare är en närvarolista där alla som arbetar på en byggarbetsplats registreras med namn, personnummer och arbetsgivare. Sedan 2016 ska den vara elektronisk i byggbranschen så att Skatteverket kan göra kontroller direkt på plats.",
              },
            },
            {
              "@type": "Question",
              name: "När behövs personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Personalliggare krävs normalt när byggkostnaden överstiger fyra prisbasbelopp (236 800 kr 2026), om inget undantag gäller. Både byggherren och varje företag på plats har ansvar.",
              },
            },
            {
              "@type": "Question",
              name: "Hur länge ska en personalliggare sparas?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Personalliggaren ska sparas i två år efter att byggprojektet avslutats. Byggliggaren sparar allt automatiskt i molnet — du behöver inte tänka på det.",
              },
            },
          ],
        }),
      },
    ],

  }),
  component: PersonalliggarePage,
});

function PersonalliggarePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            Uppfyller Skatteverkets krav
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare – digital personalliggare för byggbranschen
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggaren är en digital personalliggare som uppfyller Skatteverkets krav på elektronisk
            personalliggare. Ingen app, ingen installation — arbetarna checkar in via QR-kod direkt i mobilen.
          </p>

          <figure className="mt-8 rounded-lg overflow-hidden border border-border bg-card">
            <img
              src={heroImageOptimized}
              alt="Personalliggare utan krångel – byggarbetare använder Byggliggaren-appen för QR-incheckning på byggarbetsplats"
              title="Personalliggare för bygg – QR-incheckning i mobil och webbläsare"
              width={1280}
              height={720}
              loading="eager"
              className="w-full h-auto"
            />
            <figcaption className="px-4 py-2 text-xs text-muted-foreground">
              Personalliggare utan krångel – Byggliggaren fungerar i både app och webbläsare och uppfyller Skatteverkets krav.
            </figcaption>
          </figure>


          <div className="mt-6 flex flex-wrap items-center gap-4">
            <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
            <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
              Se Skatteverkets krav →
            </Link>
          </div>
          <div className="mt-4">
            <ProjectCounter />
          </div>

          <h2 className="text-2xl font-semibold mt-12">Vad är en personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            En personalliggare är en närvarolista över alla som arbetar på en byggarbetsplats. Den ska
            innehålla namn, personnummer och vilket företag personen tillhör, samt tid för in- och utcheckning.
            Sedan 1 januari 2016 ska liggaren vara elektronisk i byggbranschen — pappersliggare är inte
            tillåten.
          </p>

          <h2 className="text-2xl font-semibold mt-10">När behövs personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            Personalliggare krävs när den totala byggkostnaden på arbetsplatsen överstiger fyra prisbasbelopp
            (236 800 kr år 2026), om inget undantag gäller. Ansvaret är delat: byggherren ska tillhandahålla utrustning för
            liggaren, och varje företag på plats ska registrera sin personal.
          </p>

          <SkatteverketSource topic="construction" />

          <h2 className="text-2xl font-semibold mt-10">Krav på elektronisk personalliggare</h2>
          <ul className="mt-3 space-y-2">
            <Row text="Alla på plats ska registreras med namn, personnummer och arbetsgivare" />
            <Row text="In- och utcheckning ska ske i realtid" />
            <Row text="Skatteverket ska kunna kontrollera liggaren direkt på plats" />
            <Row text="Uppgifterna ska sparas i två år efter projektets slut" />
            <Row text="Saknas liggaren tas kontrollavgift ut – 12 500 kr per kontroll" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Roller och ansvar – byggherre, huvudentreprenör och underentreprenör</h2>
          <p className="mt-3 text-muted-foreground">
            Ansvaret för personalliggaren är delat. <span className="text-foreground font-medium">Byggherren</span> är
            juridiskt ansvarig för att en <Link to="/elektronisk-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">elektronisk
            personalliggare</Link> finns på byggarbetsplatsen och ska anmäla
            byggarbetsplatsen till Skatteverket. <span className="text-foreground font-medium">Huvudentreprenören</span> eller
            <span className="text-foreground font-medium"> totalentreprenören</span> ansvarar oftast för det praktiska — att
            sätta upp QR-koden, hålla koll på närvaron och se till att alla underentreprenörer registrerar sin
            personal. Varje <span className="text-foreground font-medium">underentreprenör</span> ansvarar i sin tur för
            att deras egna anställda checkar in och ut korrekt.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Personalliggare utan ID06 – vad är skillnaden?</h2>
          <p className="mt-3 text-muted-foreground">
            Många tror att ID06 är ett krav för en personalliggare som uppfyller Skatteverkets regler, men Skatteverket kräver inte ID06 i
            sig — bara att personalliggaren uppfyller reglerna kring registrering och närvaro. Skillnaden mellan
            ID06 och en personalliggare som Byggliggaren är att ID06 är ett separat behörighetssystem med kort
            och kortläsare, medan Byggliggaren är en ren digital personalliggare där incheckning sker via QR-kod
            i mobilen — utan dyra kort, läsare eller långa abonnemang. Läs mer om vår <Link to="/digital-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">digitala
            personalliggare</Link> eller om reglerna för <Link to="/personalliggare-bygg" className="text-primary underline underline-offset-2 hover:opacity-80">personalliggare bygg</Link>.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Varför Byggliggaren?</h2>
          <p className="mt-3 text-muted-foreground">
            Byggliggaren är gjord för mindre byggprojekt där andra system är onödigt dyra och komplicerade.
            Du skapar ett projekt, lägger till företag och personer, skriver ut QR-koden — klart på fem minuter.
            En billig personalliggare för bygg utan bindningstid och utan abonnemang som låser dig — du betalar
            bara per aktivt projekt.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="299 kr per månad och aktivt projekt — ingen bindningstid" />
            <Row text="Obegränsat antal personer och företag" />
            <Row text="QR-incheckning utan app — fungerar på alla mobiler" />
            <Row text="Stöd för utländska arbetare på 25+ språk" />
            <Row text="Live-vy över vilka som är på plats just nu" />
            <Row text="Export till CSV, Excel, PDF och XML vid Skatteverkets inspektion" />
          </ul>


          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång med digital personalliggare</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ditt första projekt på under fem minuter. Du betalar bara för aktiva projekt.
            </p>
            <div className="mt-4">
              <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
            </div>
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Row({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2 text-base">
      <MarketingCheck />
      <span>{text}</span>
    </li>
  );
}
