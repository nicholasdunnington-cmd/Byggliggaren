import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, AlertTriangle, ShieldCheck, Clock, FileWarning, BookOpen, BadgePercent } from "lucide-react";
import { SkatteverketSource, SkatteverketLink } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { BlogPriceCompare, BlogTrustRow, BlogShowcase } from "@/components/blog/BlogConversion";
import { QuickStartSignup } from "@/components/QuickStartSignup";
import { getSiteBrand } from "@/lib/site-brand";
import { FineCalculator, QuickRequirementCheck } from "@/components/KravInteractive";

export const Route = createFileRoute("/krav")({
  head: () => ({
    meta: [
      { title: "Krav på personalliggare 2026 – regler och kontrollavgift" },
      {
        name: "description",
        content:
          "Krav på personalliggare 2026: när regler gäller, beloppsgräns 236 800 kr, vem som ansvarar och kontrollavgift 12 500 kr. Skatteverkets regler i korthet.",
      },
      { property: "og:title", content: "Krav på personalliggare 2026 – Skatteverkets regler i korthet" },
      { property: "og:description", content: "Skatteverkets krav på elektronisk personalliggare i byggbranschen – vad gäller, kontrollavgift och vem som ansvarar. Enkel lösning i webb eller app." },
      { property: "og:url", content: "https://byggliggaren.com/krav" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],

    links: [{ rel: "canonical", href: "https://byggliggaren.com/krav" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Skatteverkets krav", item: "https://byggliggaren.com/krav" },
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
              name: "När är det krav på personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "När reglerna är tillämpliga och den totala byggkostnaden överstiger fyra prisbasbelopp (236 800 kr 2026). Privatbostad med en fysisk person som byggherre är normalt undantagen.",
              },
            },
            {
              "@type": "Question",
              name: "Vilka avgifter gäller om personalliggare saknas?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Skatteverket tar ut 12 500 kr per kontroll om liggare saknas, plus 2 500 kr per oregistrerad person på plats.",
              },
            },
            {
              "@type": "Question",
              name: "Vem ansvarar för personalliggaren?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggherren ansvarar för att liggaren finns på arbetsplatsen. Varje entreprenör ansvarar för att registrera sina egna anställda.",
              },
            },
            {
              "@type": "Question",
              name: "Ska arkitekter, konsulter och besiktningsmän registreras i personalliggaren?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Normalt inte. Enligt Skatteverket räknas arkitektverksamhet och teknisk konsultverksamhet, till exempel besiktning och oberoende kontrollbesiktning, inte som byggverksamhet. Den som bara utför sådana uppgifter på byggarbetsplatsen ska därför inte föras in i någon personalliggare. Det avgörande är vilka arbetsuppgifter personen faktiskt utför.",
              },
            },
            {
              "@type": "Question",
              name: "Vilka andra ska eller ska inte registreras?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Arbetsledare ska registreras även vid korta besök. Bemanningspersonal registreras hos den entreprenör de arbetar för. Gymnasiepraktikanter registreras hos företaget där de gör sin praktik, medan praoelever från grundskolan och deltagare i studiebesök inte ska registreras.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: KravPage,
});

function KravPage() {
  return (
    <div className="min-h-screen bg-background">
      <MarketingHeader maxWidth="max-w-3xl" />

      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-5">
          <ArrowLeft className="h-4 w-4" /> Tillbaka
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight">Krav på personalliggare 2026 – Skatteverkets regler och kontrollavgift</h1>
        <p className="mt-2 text-muted-foreground">
          Skatteverket kräver elektronisk personalliggare på alla byggarbetsplatser över fyra
          prisbasbelopp. Gör de oannonserade kontrollbesök och saknas en korrekt förd liggare
          utgår kontrollavgift direkt på plats — både mot byggherre och entreprenör.
        </p>
        <p className="mt-3 text-base text-muted-foreground">
          Faktagranskad 14 juni 2026. Källa: {" "}
          <SkatteverketLink />.
        </p>

        <section aria-labelledby="krav-snabbfakta" className="mt-6 rounded-lg border border-border bg-card p-5">
          <h2 id="krav-snabbfakta" className="text-lg font-semibold">Krav på personalliggare i korthet</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li><strong className="text-foreground">Lagkrav sedan 2016</strong> på byggarbetsplatser enligt skatteförfarandelagen.</li>
            <li><strong className="text-foreground">Beloppsgräns:</strong> gäller när byggkostnaden överstiger fyra prisbasbelopp (236 800 kr 2026, exkl. moms).</li>
            <li><strong className="text-foreground">Registrering:</strong> varje person ska registreras elektroniskt när arbetspasset börjar och slutar.</li>
            <li><strong className="text-foreground">Ansvar:</strong> byggherren anmäler byggarbetsplatsen och ser till att liggare finns; varje entreprenör registrerar sin personal.</li>
            <li><strong className="text-foreground">Kontrollavgift:</strong> 12 500 kr om liggare saknas, plus 2 500 kr per person som inte är registrerad.</li>
          </ul>
        </section>


        <div className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold text-foreground">Kontrollavgift vid brist</div>
            <p className="text-muted-foreground mt-1">
              <span className="font-medium text-foreground">12 500 kr</span> per kontroll om liggare saknas, plus <span className="font-medium text-foreground">2 500 kr</span> per oregistrerad person. Avgiften kan tas ut för både byggherre och entreprenör vid samma kontroll.
            </p>
          </div>
        </div>

        {getSiteBrand() === "byggliggaren" && <><QuickRequirementCheck /><FineCalculator /></>}

        <div className="mt-8">
          <BlogPriceCompare />
        </div>

        <section className="mt-8 grid sm:grid-cols-2 gap-4">
          <Card icon={<ShieldCheck className="h-5 w-5" />} title="När krävs det?">
            När reglerna är tillämpliga och byggkostnaden överstiger fyra prisbasbelopp (236 800 kr 2026).
          </Card>
          <Card icon={<Clock className="h-5 w-5" />} title="Vad ska registreras?">
            Namn, personnummer och företag för alla på plats — med tidpunkt för in- och utcheckning, dagligen.
          </Card>
          <Card icon={<FileWarning className="h-5 w-5" />} title="Ansvar">
            Byggherren ansvarar för att liggaren finns. Varje entreprenör ansvarar för sina egna anställda.
          </Card>
          <Card icon={<ShieldCheck className="h-5 w-5" />} title="Tillgänglig & sparad">
            Liggaren ska finnas tillgänglig på arbetsplatsen vid kontroll och sparas i två år efter projektets slut.
          </Card>
        </section>

        {getSiteBrand() === "byggliggaren" && <section className="mt-8 border-y border-border py-6" aria-labelledby="krav-start-title">
          <h2 id="krav-start-title" className="text-xl font-semibold">Kom igång med din personalliggare</h2>
          <p className="mt-2 text-sm text-muted-foreground">299 kr/mån per projekt · exkl. moms · ingen bindningstid</p>
          <div className="max-w-md"><QuickStartSignup /></div>
        </section>}

        <section className="mt-10 space-y-6">
          <div>
            <h2 className="text-xl font-semibold">Lagkrav 2016 – elektronisk personalliggare i byggbranschen</h2>
            <p className="mt-2 text-base text-muted-foreground">
              Sedan 1 januari 2016 är det lagkrav på elektronisk personalliggare i byggbranschen. Reglerna
              infördes för att motverka svartarbete och ge Skatteverket möjlighet att göra kontrollbesök
              direkt på byggarbetsplatsen. Pappersliggare är inte tillåten — liggaren måste vara digital
              och tillgänglig vid kontroll.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold">Fyra prisbasbelopp – när blir det krav?</h2>
            <p className="mt-2 text-base text-muted-foreground">
              Kravet på elektronisk personalliggare gäller på byggarbetsplatser där den totala byggkostnaden
              överstiger fyra prisbasbelopp (236 800 kr 2026), om inget undantag gäller. Det räcker alltså med ett ganska litet
              byggprojekt för att lagkravet ska gälla — och byggherren ska anmäla arbetsplatsen till
              Skatteverket innan arbetet börjar.
            </p>
            <SkatteverketSource topic="developer" />
          </div>

          <div>
            <h2 className="text-xl font-semibold">Kontrollbesök, kontrollavgift och böter</h2>
            <p className="mt-2 text-base text-muted-foreground">
              Skatteverket gör oannonserade kontrollbesök på byggarbetsplatser. Saknas en korrekt förd
              elektronisk personalliggare tas en kontrollavgift ut på <span className="font-medium text-foreground">12 500 kr</span> per
              kontroll, plus <span className="font-medium text-foreground">2 500 kr</span> per oregistrerad person
              på plats. Vid upprepade brister kan ytterligare böter och kontrollavgifter för personalliggare
              i bygg tas ut — både mot byggherre och entreprenör vid samma kontroll.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold">Lagring – hur länge ska personalliggaren sparas?</h2>
            <p className="mt-2 text-base text-muted-foreground">
              Personalliggaren ska finnas tillgänglig under hela byggprojektet och sparas i två år efter
              avslutad byggverksamhet. Byggliggaren lagrar din personalliggare säkert i molnet i flera år
              utan extra kostnad — så att du alltid kan visa upp historiken vid en kontroll.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold">Vem ska registreras – och vem ska inte?</h2>
            <p className="mt-2 text-base text-muted-foreground">
              Alla som är verksamma i byggverksamheten på arbetsplatsen ska registreras, även
              arbetsledare som bara är på plats en kort stund. Bemanningspersonal registreras hos den
              entreprenör de arbetar för, och gymnasiepraktikanter hos företaget där de gör sin praktik.
            </p>
            <p className="mt-3 text-base text-muted-foreground">
              <strong className="text-foreground">Arkitekter, konsulter och besiktningsmän</strong> ska
              normalt inte registreras. Enligt Skatteverket räknas arkitektverksamhet och teknisk
              konsultverksamhet – till exempel besiktning och oberoende kontrollbesiktning – inte som
              byggverksamhet. Det avgörande är vilka arbetsuppgifter personen faktiskt utför på plats.
              Praoelever från grundskolan och deltagare i studiebesök ska inte heller registreras.
            </p>
            <SkatteverketSource topic="developer" />
          </div>

          <div>
            <h2 className="text-xl font-semibold">Kan man beställa personalliggare hos Skatteverket?</h2>
            <p className="mt-2 text-base text-muted-foreground">
              Nej. Skatteverket säljer eller tillhandahåller inte personalliggare — myndigheten anger
              reglerna och gör kontroller. Du väljer själv en leverantör av elektronisk
              personalliggare. Det enda du <em>anmäler</em> till Skatteverket är själva byggarbetsplatsen,
              vilket du gör innan arbetet startar via tjänsten "Anmäl byggarbetsplats" på skatteverket.se.
              Se <SkatteverketLink topic="developer" />.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-semibold">Skatteverket personalliggare bygg – kontrollbesöket steg för steg</h2>
            <p className="mt-2 text-base text-muted-foreground">
              Skatteverkets handläggare kommer oannonserat till byggarbetsplatsen. De begär att se
              personalliggaren på plats — antingen i mobil, surfplatta eller dator. Liggaren ska visa
              alla som är på plats just nu samt historik. Saknas uppgifter eller är liggaren förd på
              papper utfärdas kontrollavgift direkt. Med Byggliggaren öppnar du live-vyn i mobilen
              och visar upp incheckade personer på sekunder.
            </p>
          </div>

        </section>

        {getSiteBrand() === "byggliggaren" && <section className="mt-10 rounded-lg border border-border bg-card p-5" aria-labelledby="krav-amv-title">
          <h2 id="krav-amv-title" className="text-xl font-semibold">Skatteverket och Arbetsmiljöverket – två olika kontroller på samma bygge</h2>
          <p className="mt-2 text-base text-muted-foreground">
            Skatteverket kontrollerar personalliggaren. Arbetsmiljöverket kan vid en inspektion fråga
            efter arbetsmiljöplanen, som enligt AFS 2023:3 ska finnas för byggarbetsplatsen och vara
            tillgänglig för dem som arbetar där. Med tillägget Arbetsmiljö & Entreprenaddagbok (229 kr/mån per
            projekt exkl. moms) öppnas planen i mobilen vid första incheckningen, och varje
            godkännande sparas med namn, företag, tidpunkt och planversion. Ni kan ladda ner en
            godkännanderapport som underlag vid inspektionen.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Byggliggaren hjälper er att dela planen och visa vem som har tagit del av den. Planens
            innehåll och arbetsmiljön på plats ansvarar byggherren och BAS-P/BAS-U för.{" "}
            <Link to="/blogg/$slug" params={{ slug: "personalliggare-och-arbetsmiljoplan-i-samma-qr-kod" }} className="font-medium text-primary hover:underline">Läs mer om arbetsmiljöplanen i samma QR-kod</Link>
          </p>
        </section>}

        <div className="mt-10">
          <BlogShowcase />
        </div>

        <div className="mt-8">
          <BlogTrustRow />
        </div>

        <aside className="mt-10">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            Relaterade artiklar
          </h2>
          <p className="mt-1 text-base text-muted-foreground">
            Fördjupa dig i regler, krav och kontrollavgifter för personalliggare.
          </p>
          <div className="mt-4 grid sm:grid-cols-3 gap-4">
            <ArticleCard
              href="/blogg/nya-krav-byggliggare-personalliggare-2027"
              title="Nya krav 2027"
              excerpt="Så påverkar de skärpta reglerna din byggarbetsplats och kontrollavgifter."
            />
            <ArticleCard
              href="/blogg/id06-inget-krav-for-personalliggare"
              title="ID06 – inget krav"
              excerpt="Personalliggare Skatteverket krav: vad som verkligen gäller och vad som är valfritt."
            />
            <ArticleCard
              href="/blogg/skatteverket-kontroll-personalliggare-bygg-2026"
              title="Skatteverkets kontroll"
              excerpt="Så klarar du oanmälda kontrollbesök 2026 – checklista och kontrollavgifter."
            />
          </div>
        </aside>

        <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-border pt-6">
          <CtaPill to="/login" className="activate-pulse">Starta ett projekt — 299 kr/mån</CtaPill>
          <Link
            to="/behover-jag-personalliggare"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Testa om jag behöver en personalliggare?
          </Link>
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <BadgePercent className="h-4 w-4 text-primary" />
          299 kr/mån · 20 % rabatt första månaden med koden TESTA20
        </p>
        <div className="mt-3">
        </div>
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

function ArticleCard({ href, title, excerpt }: { href: string; title: string; excerpt: string }) {
  return (
    <Link to={href} className="group block border border-border rounded-lg bg-card p-4 hover:border-primary/50 transition-colors">
      <h3 className="font-semibold text-sm group-hover:text-primary transition-colors">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{excerpt}</p>
    </Link>
  );
}
