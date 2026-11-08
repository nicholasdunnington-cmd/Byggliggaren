import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Zap, Wallet, ArrowRight } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { GoogleReviewCard } from "@/components/GoogleReviewCard";
import { aggregateRatingJsonLd, reviewsJsonLd } from "@/data/google-reviews";

const SITE_ORIGIN = "https://byggliggaren.com";

export const Route = createFileRoute("/digital-personalliggare")({
  head: () => ({
    meta: [
      { title: "Digital personalliggare – vad är det och hur fungerar det?" },
      {
        name: "description",
        content:
          "Vad är en digital personalliggare, vad kräver Skatteverket och hur fungerar QR-incheckning i mobilen? Guide för byggföretag – 299 kr/mån, utan bindningstid.",
      },
      { property: "og:title", content: "Digital personalliggare – vad är det och hur fungerar det?" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare som uppfyller Skatteverkets krav. Den smidiga personalliggaren – i webbläsare eller app. App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren. QR-incheckning, igång på fem minuter.",
      },
      { property: "og:url", content: "https://byggliggaren.com/digital-personalliggare" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/digital-personalliggare" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Digital personalliggare", item: "https://byggliggaren.com/digital-personalliggare" },
          ],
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
              name: "Vad är en elektronisk personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "En elektronisk personalliggare är en elektronisk närvarolista för byggarbetsplatser. Alla som arbetar checkar in och ut digitalt, oftast via QR-kod i mobilen, och uppgifterna sparas så att Skatteverket kan kontrollera dem direkt på plats.",
              },
            },
            {
              "@type": "Question",
              name: "Vad kostar en elektronisk personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggliggaren kostar 299 kr per månad och aktivt byggprojekt. Inga uppstartsavgifter och ingen bindningstid. Obegränsat antal personer och företag ingår.",
              },
            },
            {
              "@type": "Question",
              name: "Finns det en gratis elektronisk personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Gratisalternativ finns men har oftast begränsningar i antal projekt, personer eller export. Byggliggaren har en fri provperiod och därefter en fast kostnad på 299 kr/mån per projekt utan dolda avgifter.",
              },
            },
            {
              "@type": "Question",
              name: "Behöver man installera en app för elektronisk personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej, inte med Byggliggaren. Tjänsten är helt webbaserad. Arbetarna skannar en QR-kod på arbetsplatsen och checkar in direkt i mobilens webbläsare — ingen App Store eller Google Play behövs.",
              },
            },
            {
              "@type": "Question",
              name: "Vilken elektronisk personalliggare är bäst för småföretag?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "För småföretag, enmansföretag och underentreprenörer är Byggliggaren ofta det mest prisvärda valet — en personalliggare som möter Skatteverkets krav, QR-incheckning utan app och pris per aktivt projekt i stället för fast årsabonnemang.",
              },
            },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: "Byggliggaren – digital personalliggare",
          image: [`${SITE_ORIGIN}/produkt-personalliggare.webp`],
          description:
            "Digital personalliggare för byggarbetsplatser med QR-incheckning i mobilen, export till Skatteverkets XML och app och webb i priset.",
          brand: { "@type": "Brand", name: "Byggliggaren" },
          aggregateRating: aggregateRatingJsonLd(),
          review: reviewsJsonLd(),
          offers: {
            "@type": "Offer",
            price: "299",
            priceCurrency: "SEK",
            availability: "https://schema.org/InStock",
            url: "https://byggliggaren.com/digital-personalliggare",
          },
        }),
      },
    ],
  }),
  component: DigitalPersonalliggarePage,
});

function DigitalPersonalliggarePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            Uppfyller Skatteverkets krav på elektronisk personalliggare
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Digital personalliggare – vad är det, hur fungerar det och vad kräver Skatteverket?
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            En digital personalliggare är en elektronisk närvarolista där alla som arbetar på en
            byggarbetsplats registrerar när de börjar och slutar sitt pass. Istället för en fast
            terminal vid grinden checkar personalen in med en QR-kod i sin egen mobil, och
            liggaren kan visas direkt vid Skatteverkets kontroll. Byggliggaren möter Skatteverkets
            krav och kostar 299 kr per månad och aktivt projekt.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
            <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
              Se Skatteverkets krav →
            </Link>
          </div>
          <div className="mt-4">
          </div>

          <section className="mt-10 grid sm:grid-cols-3 gap-4">
            <Card icon={<Zap className="h-5 w-5" />} title="Igång på fem minuter">
              Skapa projekt, skriv ut QR-koden, klart. Inga onboarding-möten eller installationer.
            </Card>
            <Card icon={<ShieldCheck className="h-5 w-5" />} title="Möter Skatteverkets krav">
              Strukturerad data och XML-export enligt Skatteverkets format vid kontrollbesök.
            </Card>
            <Card icon={<Wallet className="h-5 w-5" />} title="299 kr/mån per projekt">
              Obegränsat antal personer och företag. Ingen bindningstid — säg upp när du vill.
            </Card>
          </section>

          <h2 className="text-2xl font-semibold mt-12">Vad är en digital personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            En digital personalliggare är en elektronisk närvarolista där alla som arbetar på en
            byggarbetsplats registreras med namn, personnummer och arbetsgivare. Skillnaden mot
            en pappersliggare är att uppgifterna sparas i ett datasystem som Skatteverket kan
            granska direkt. Sedan 1 januari 2016 är digital personalliggare ett lagkrav i
            byggbranschen — pappersliggare är inte längre tillåten. Skatteverket använder begreppet
            <Link to="/elektronisk-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80"> elektronisk personalliggare</Link> i lagtexten.
          </p>

          <SkatteverketSource topic="construction" />

          <h2 className="text-2xl font-semibold mt-10">Så fungerar en digital personalliggare med QR-kod</h2>
          <ol className="mt-3 space-y-3 list-decimal list-inside text-muted-foreground">
            <li><span className="text-foreground font-medium">Skapa projektet i webben</span> — lägg till adress, byggherre och företag.</li>
            <li><span className="text-foreground font-medium">Skriv ut QR-koden</span> och sätt upp den vid arbetsplatsens entré.</li>
            <li><span className="text-foreground font-medium">Arbetarna skannar koden</span> med mobilen och checkar in på under fem sekunder.</li>
            <li><span className="text-foreground font-medium">Allt loggas i realtid</span> — du ser live vilka som är på plats och kan exportera till Skatteverket när som helst.</li>
          </ol>

          <h2 className="text-2xl font-semibold mt-10">Pris – vad kostar en digital personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            Marknaden för digital personalliggare har historiskt varit dyr — fastprisabonnemang
            från 500 kr/mån och uppåt, ofta med bindningstid på 12 månader oavsett om byggprojektet
            är aktivt eller inte. Byggliggaren bryter den modellen:
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="299 kr per månad och aktivt projekt — du betalar bara för månader då projektet pågår" />
            <Row text="Inga uppstartsavgifter, inga kortavgifter, inget årsabonnemang" />
            <Row text="Obegränsat antal personer, företag och underentreprenörer ingår" />
            <Row text="Säg upp eller pausa när du vill" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Digital personalliggare utan app</h2>
          <p className="mt-3 text-muted-foreground">
            En vanlig invändning mot digital personalliggare är att hantverkarna inte vill ladda
            ner ännu en app. Byggliggaren kräver ingen app — incheckning sker i mobilens vanliga
            webbläsare när QR-koden skannas. Det fungerar på alla mobiler, oavsett om hantverkaren
            har iPhone eller Android, och oavsett om personen finns i din organisation eller är
            tillfälligt på plats som underentreprenör.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Stöd för utländska arbetare</h2>
          <p className="mt-3 text-muted-foreground">
            Incheckningsflödet finns på 25+ språk — inklusive polska, engelska, rumänska, arabiska,
            ukrainska och tyska. Hantverkaren väljer själv språk första gången, så att Skatteverkets
            krav på korrekt registrering uppfylls även när arbetslaget är internationellt.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Bästa digitala personalliggaren för småföretag</h2>
          <p className="mt-3 text-muted-foreground">
            För enmansföretag, underentreprenörer och mindre byggfirmor är Byggliggaren ofta det
            mest prisvärda valet. Du slipper investera i kortläsare, extra hårdvara eller
            månadsavgifter för funktioner du inte använder. Du betalar per aktivt byggprojekt
            och får en personalliggare som möter Skatteverkets krav — inget mer.
          </p>

          <GoogleReviewCard className="mt-12" />

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång med digital personalliggare idag</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ditt första projekt på under fem minuter. Du betalar bara för aktiva projekt.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link to="/login" className="activate-pulse-self inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
                Starta ett projekt
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/personalliggare-bygg" className="text-sm font-medium text-primary hover:underline">
                Mer om personalliggare bygg →
              </Link>
            </div>
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <div className="flex items-center gap-2 text-primary">{icon}<span className="font-semibold text-foreground text-sm">{title}</span></div>
      <p className="mt-2 text-base text-muted-foreground leading-snug">{children}</p>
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
