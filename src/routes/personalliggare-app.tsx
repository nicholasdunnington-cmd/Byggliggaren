import { createFileRoute, Link } from "@tanstack/react-router";
import { Smartphone, Zap, Globe, ArrowRight, QrCode, BadgePercent } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { BlogPriceCompare, BlogShowcase, BlogTrustRow } from "@/components/blog/BlogConversion";

export const Route = createFileRoute("/personalliggare-app")({
  head: () => ({
    meta: [
      { title: "Personalliggare app & e-liggare app | Byggliggaren" },
      {
        name: "description",
        content:
          "Elektronisk personalliggare i app och webbläsare. QR-incheckning direkt i mobilen utan nedladdning. 299 kr/mån per aktivt projekt.",
      },
      { property: "og:title", content: "Personalliggare app & online – elektronisk personalliggare i mobilen" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare som fungerar både som app och online i webbläsaren. QR-incheckning i mobilen, ingen installation, 299 kr/mån per projekt.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-app" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-app" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Personalliggare app", item: "https://byggliggaren.com/personalliggare-app" },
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
              name: "Finns Byggliggaren som personalliggare-app?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja. Byggliggaren fungerar både som installerbar app (PWA) och direkt online i mobilens webbläsare. Arbetarna kan checka in via QR-kod utan att ladda ner något från App Store eller Google Play.",
              },
            },
            {
              "@type": "Question",
              name: "Vad är skillnaden mellan elektronisk personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ingen — begreppen används synonymt i lagtexten. Skatteverket kräver att personalliggaren förs elektroniskt/digitalt sedan 2016. Både app- och webblösningar räknas som elektronisk personalliggare så länge de uppfyller kraven.",
              },
            },
            {
              "@type": "Question",
              name: "Fungerar personalliggare online utan internet på plats?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggliggaren fungerar via 4G/5G eller wifi. Alla moderna byggarbetsplatser har mobiltäckning, och incheckningen tar bara några sekunder — kortare tid än en pappersliggare skulle kräva.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: PersonalliggareAppPage,
});

function PersonalliggareAppPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <Smartphone className="h-3.5 w-3.5" />
            App + online i samma tjänst
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare app & online – digital personalliggare i mobilen
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggaren är en digital och elektronisk personalliggare som fungerar både som app
            och direkt online i webbläsaren. Arbetarna checkar in via QR-kod i mobilen — utan att
            ladda ner något. Perfekt för byggföretag, hantverkare och entreprenörer som vill ha
            en personalliggare app som bara funkar.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
            <Link to="/jamfor" className="text-sm font-medium text-primary hover:underline">
              Jämför med andra appar →
            </Link>
          </div>
          <div className="mt-4"><ProjectCounter /></div>

          <section className="mt-10 grid sm:grid-cols-3 gap-4">
            <Card icon={<QrCode className="h-5 w-5" />} title="QR-incheckning i mobilen">
              Arbetaren skannar QR-koden och är incheckad på tre sekunder — ingen app krävs.
            </Card>
            <Card icon={<Globe className="h-5 w-5" />} title="Personalliggare online">
              Kör allt i webbläsaren. Samma inlogg funkar på mobil, surfplatta och dator.
            </Card>
            <Card icon={<Zap className="h-5 w-5" />} title="Installerbar app (PWA)">
              Vill du ha en ikon på hemskärmen? "Lägg till på hemskärm" — då blir det en app.
            </Card>
          </section>

          <div className="mt-10">
            <BlogPriceCompare />
          </div>

          <h2 className="text-2xl font-semibold mt-12">Personalliggare app eller webblösning – varför inte båda?</h2>
          <p className="mt-3 text-muted-foreground">
            De flesta konkurrenter tvingar dig välja: antingen tung app med installationer och
            ID06-kort, eller enkel webbversion utan mobilstöd. Byggliggaren är byggd som en
            modern personalliggare-app <em>och</em> som en online-tjänst i samma lösning. Du
            väljer själv — arbetslaget använder oftast QR-koden direkt i mobilen, medan
            platschefen administrerar projektet i webbläsaren.
          </p>

          <h2 className="text-2xl font-semibold mt-10">E-liggare app – samma sak som personalliggare app</h2>
          <p className="mt-3 text-muted-foreground">
            Många söker efter en <em>e-liggare app</em> eller <em>eliggare app</em>. E-liggare är
            bara ett kortare ord för elektronisk personalliggare. Byggliggaren är en e-liggare app
            där arbetarna checkar in och ut med mobilen via QR-kod, och där du som ansvarig ser
            vilka som är på plats i realtid. Vår e-liggare app möter Skatteverkets krav och
            kostar 299 kr per aktivt projekt och månad, utan bindningstid.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="E-liggare app utan nedladdning – fungerar i mobilens webbläsare" />
            <Row text="In- och utcheckning på några sekunder med QR-kod" />
            <Row text="Visa e-liggaren direkt för Skatteverket vid kontroll" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Så använder du personalliggare i mobilen</h2>
          <ol className="mt-3 space-y-3 list-decimal list-inside text-muted-foreground">
            <li><span className="text-foreground font-medium">Skapa projektet online</span> — logga in, lägg till adress och företag.</li>
            <li><span className="text-foreground font-medium">Skriv ut QR-koden</span> och sätt upp vid entrén.</li>
            <li><span className="text-foreground font-medium">Arbetarna skannar med mobilkameran</span> och checkar in direkt.</li>
            <li><span className="text-foreground font-medium">Se live-status</span> i din app eller webbläsare — exportera XML till Skatteverket när som helst.</li>
          </ol>

          <div className="mt-10">
            <BlogShowcase />
          </div>

          <h2 className="text-2xl font-semibold mt-10">Digital eller elektronisk personalliggare – vad är skillnaden?</h2>
          <p className="mt-3 text-muted-foreground">
            Ingen. Skatteverket använder termen <em>elektronisk personalliggare</em> i lagtexten,
            medan branschen ofta säger <em>digital personalliggare</em>. Det är samma sak — och
            Byggliggaren uppfyller båda begreppen. Det avgörande är att uppgifterna sparas
            digitalt och kan visas för Skatteverket direkt på plats.
          </p>

          <SkatteverketSource topic="construction" />

          <h2 className="text-2xl font-semibold mt-10">För byggföretag, hantverkare och entreprenörer</h2>
          <p className="mt-3 text-muted-foreground">
            Byggliggaren används av allt från enmansföretag och snickare till större
            byggentreprenörer och mark-/anläggningsfirmor. Prismodellen är densamma oavsett
            storlek: 299 kr per aktivt projekt och månad, obegränsat antal personer. Det gör
            Byggliggaren till en billig personalliggare app – och ett komplett{" "}
            <Link to="/personalliggare-system" className="text-primary underline underline-offset-2">personalliggare system</Link>{" "}
            som du kan köpa på fem minuter.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="Personalliggare app för byggföretag och byggfirmor" />
            <Row text="Digital personalliggare online för entreprenörer och underentreprenörer" />
            <Row text="Elektronisk personalliggare mobil för hantverkare på mindre projekt" />
            <Row text="Personalliggare i mobilen för snickeri, mark, anläggning och ROT" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">För platschefen – flera projekt i samma vy</h2>
          <p className="mt-3 text-muted-foreground">
            Läs vår <Link to="/blogg/$slug" params={{ slug: "personalliggare-app-branschguide" }} className="text-primary underline underline-offset-2">branschguide till personalliggare-app</Link> för bygg,
            restaurang, frisör, fordonsservice, tvätteri och livsmedelsgrossist.
          </p>
          <p className="mt-3 text-muted-foreground">
            Platschefen kan öppna samma konto i mobil, surfplatta eller dator och växla mellan
            arbetsplatser utan separata installationer. Varje projekt har en egen QR-kod, aktuell
            närvarolista och historik. Det gör det enkelt att kontrollera bemanningen på morgonen,
            följa vilka företag som är på plats och ta fram underlag inför ett kontrollbesök.
          </p>
          <p className="mt-3 text-muted-foreground">
            Appen är en installerbar webbapp. Det betyder att den kan läggas på hemskärmen och öppnas
            som en vanlig app, samtidigt som uppdateringar kommer automatiskt. Arbetare behöver inte
            installera något alls för att checka in: mobilens kamera och en vanlig webbläsare räcker.
            Registreringen skickas säkert till projektets personalliggare och blir direkt synlig för
            behöriga projektansvariga.
          </p>

          <div className="mt-10">
            <BlogTrustRow />
          </div>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Testa personalliggare-appen idag</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ditt första projekt på fem minuter. Betala bara för aktiva projekt.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link to="/login" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
                Starta ett projekt
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/digital-personalliggare" className="text-sm font-medium text-primary hover:underline">
                Mer om digital personalliggare →
              </Link>
            </div>
            <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <BadgePercent className="h-4 w-4" />
              Från 239 kr första månaden med koden TESTA20
            </p>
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
