import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Users, ArrowRight } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";

export const Route = createFileRoute("/personalliggare-rot-id06")({
  head: () => ({
    meta: [
      { title: "Personalliggare för ROT och underentreprenörer | Byggliggaren" },
      {
        name: "description",
        content:
          "Elektronisk personalliggare för ROT och underentreprenörer. Uppfyll Skatteverkets krav utan krav på ID06-kort. 299 kr/mån per projekt.",
      },
      { property: "og:title", content: "Personalliggare för ROT, ID06 och underentreprenörer" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare för ROT, ID06 och underentreprenörer. Full Skatteverket-kompatibilitet utan att du tvingas in i ID06-ekosystemet.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-rot-id06" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-rot-id06" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Behöver man ID06 för personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej. Skatteverket kräver en elektronisk personalliggare — inte ID06-kort. ID06 är en branschstandard som vissa byggherrar kräver, men det är inget krav enligt lag. Med Byggliggaren fyller du Skatteverkets krav utan ID06-abonnemang.",
              },
            },
            {
              "@type": "Question",
              name: "Måste ROT-företag föra personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja, om byggkostnaden på arbetsplatsen förväntas överstiga fyra prisbasbelopp (ca 232 000 kr 2026). Enskilda ROT-jobb under den nivån är undantagna, men byggherren kan ändå kräva registrering.",
              },
            },
            {
              "@type": "Question",
              name: "Vem ansvarar för personalliggaren när det är underentreprenörer på plats?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggherren ansvarar för att en personalliggare finns. Varje entreprenör och underentreprenör ansvarar för att deras egna anställda registreras. Byggliggaren låter alla företag på samma projekt checka in i samma liggare.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: PersonalliggareRotId06Page,
});

function PersonalliggareRotId06Page() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            Skatteverket-kompatibel utan ID06-tvång
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare vid ROT-arbete och för underentreprenörer utan ID06
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggaren är en digital och elektronisk personalliggare byggd för entreprenörer,
            underentreprenörer och ROT-företag. Du uppfyller Skatteverkets krav utan att tvingas
            in i ID06-ekosystemet — men om byggherren kräver ID06 fungerar Byggliggaren parallellt.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
            <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
              Se Skatteverkets krav →
            </Link>
          </div>
          <div className="mt-4"><ProjectCounter /></div>

          <section className="mt-10 grid sm:grid-cols-3 gap-4">
            <Card icon={<Users className="h-5 w-5" />} title="För ROT-företag">
              Enkel personalliggare för ROT-arbeten när jobbet passerar 4 prisbasbelopp.
            </Card>
            <Card icon={<Users className="h-5 w-5" />} title="Underentreprenörer ingår">
              Obegränsat antal företag i samma projekt – alla checkar in i samma liggare.
            </Card>
            <Card icon={<ShieldCheck className="h-5 w-5" />} title="Utan ID06-abonnemang">
              Uppfyller Skatteverkets krav utan att kräva ID06-kort eller kortläsare.
            </Card>
          </section>

          <h2 className="text-2xl font-semibold mt-12">Personalliggare för ROT-arbeten</h2>
          <p className="mt-3 text-muted-foreground">
            Skatteverket kräver personalliggare på byggarbetsplatser där den totala byggkostnaden
            beräknas överstiga fyra prisbasbelopp (ca 232 000 kr 2026). Många ROT-jobb ligger just
            över den gränsen — badrumsrenoveringar, tillbyggnader, större köksrenoveringar. Då
            behöver ROT-företaget en digital personalliggare från dag ett.
          </p>

          <SkatteverketSource topic="developer" />

          <h2 className="text-2xl font-semibold mt-10">ID06 och personalliggare – vad är skillnaden?</h2>
          <p className="mt-3 text-muted-foreground">
            ID06 är ett branschsystem för identifiering på byggarbetsplatser. Personalliggare är
            ett <em>lagkrav från Skatteverket</em>. Många blandar ihop begreppen: du behöver en
            personalliggare enligt lag, men du behöver inte ID06 för att uppfylla det. Byggherren
            kan kräva ID06 kontraktsmässigt — men det är inget Skatteverket kontrollerar.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="Digital personalliggare = Skatteverkets lagkrav (obligatoriskt)" />
            <Row text="ID06 = branschstandard (frivilligt, men ofta krav från byggherren)" />
            <Row text="Byggliggaren = uppfyller Skatteverkets krav utan ID06-abonnemang" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Personalliggare för underentreprenörer</h2>
          <p className="mt-3 text-muted-foreground">
            När flera företag arbetar på samma byggarbetsplats ska alla registreras i samma
            personalliggare. Byggherren har huvudansvar, men varje underentreprenör ansvarar för
            sina anställda. I Byggliggaren bjuder du in underentreprenörernas företag med
            organisationsnummer — deras arbetare checkar sedan in via samma QR-kod som resten
            av bygget.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Byggentreprenörens ansvar</h2>
          <p className="mt-3 text-muted-foreground">
            Som byggentreprenör eller byggherre riskerar du kontrollavgifter på 12 500 kr per
            tillfälle plus 2 500 kr per person som saknas i liggaren om Skatteverket kommer på
            oanmält besök. En digital personalliggare med Byggliggaren tar bort risken helt —
            realtidsdata, XML-export och full historik för minst 2 år bakåt.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Checklista före ett ROT-projekt</h2>
          <ul className="mt-3 space-y-2">
            <Row text="Bedöm den sammanlagda byggkostnaden för hela arbetsplatsen, inte varje faktura för sig" />
            <Row text="Kontrollera vem som är byggherre och om något undantag från reglerna gäller" />
            <Row text="Anmäl byggarbetsplatsen innan arbetet börjar när personalliggare krävs" />
            <Row text="Lägg in samtliga entreprenörer och underentreprenörer i samma liggare" />
            <Row text="Sätt upp QR-skylten synligt och säkerställ att alla checkar in och ut" />
          </ul>
          <p className="mt-3 text-muted-foreground">
            Huvudentreprenören kan samordna rutinen, men varje arbetsgivare ansvarar för att den egna
            personalen registreras korrekt. Ett ID06-kort kan vara ett avtalskrav på vissa byggen,
            men kortet ersätter inte skyldigheten att föra en tillgänglig elektronisk personalliggare.
            Byggliggaren kan användas både utan ID06 och parallellt med ett befintligt ID06-upplägg.
          </p>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång med ROT-projektet idag</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa projekt, bjud in underentreprenörer, skriv ut QR-koden. Klart på fem minuter.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link to="/login" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
                Starta ett projekt
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/personalliggare-bygg" className="text-sm font-medium text-primary hover:underline">
                Personalliggare bygg – komplett guide →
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
