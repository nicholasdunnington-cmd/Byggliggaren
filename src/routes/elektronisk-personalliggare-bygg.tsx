import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Zap, Wallet, ArrowRight, QrCode } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";

const URL = "https://byggliggaren.com/elektronisk-personalliggare-bygg";
const TITLE = "Elektronisk personalliggare bygg – regler och lösning | Byggliggaren";
const DESC =
  "Elektronisk personalliggare för byggarbetsplatser och byggföretag. Läs om krav, regler, mobil incheckning, ID06 och hur Byggliggaren fungerar.";

const FAQ = [
  {
    q: "Vem ansvarar för personalliggaren på byggarbetsplatsen?",
    a: "Byggherren ansvarar för att det finns en personalliggare på plats och för att anmäla byggarbetsplatsen till Skatteverket. Varje företag som utför arbete ansvarar i sin tur för att registrera sin egen personal i liggaren.",
  },
  {
    q: "Måste liggaren finnas tillgänglig på arbetsplatsen?",
    a: "Ja. Uppgifterna ska kunna visas för Skatteverket vid ett kontrollbesök på byggarbetsplatsen. Med en elektronisk lösning räcker det att du kan logga in och visa registreringarna, till exempel i mobilen.",
  },
  {
    q: "Räknas underentreprenörer in i liggaren?",
    a: "Ja, alla som utför arbete i byggverksamheten ska registreras – även underentreprenörer och inhyrd personal. I Byggliggaren finns ingen gräns för antal företag eller personer per projekt.",
  },
  {
    q: "Hur länge ska uppgifterna sparas?",
    a: "Uppgifterna ska bevaras i minst två år efter att byggverksamheten på arbetsplatsen avslutats. Registreringarna sparas digitalt och kan exporteras som XML, Excel eller PDF.",
  },
  {
    q: "Behöver personalen ladda ner en app?",
    a: "Nej. Incheckningen sker direkt i mobilens webbläsare när QR-koden vid entrén skannas. Den som vill kan lägga till appen på hemskärmen, men det är inget krav.",
  },
];

export const Route = createFileRoute("/elektronisk-personalliggare-bygg")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: TITLE,
          url: URL,
          description: DESC,
          inLanguage: "sv-SE",
          isPartOf: {
            "@type": "WebSite",
            name: "Byggliggaren",
            url: "https://byggliggaren.com",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Elektronisk personalliggare",
              item: "https://byggliggaren.com/elektronisk-personalliggare",
            },
            { "@type": "ListItem", position: 3, name: "Elektronisk personalliggare bygg", item: URL },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: ElektroniskPersonalliggareByggPage,
});

function ElektroniskPersonalliggareByggPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            Uppfyller Skatteverkets krav på byggarbetsplatsen
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Elektronisk personalliggare för bygg
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            På en byggarbetsplats ska det finnas en liggare som visar vilka som arbetar där just nu.
            Byggliggaren löser det med QR-kod vid entrén: personalen checkar in och ut med mobilen,
            utan bricka, kortläsare eller installation. Här går vi igenom reglerna, hur
            registreringen fungerar i praktiken och vad det kostar.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
            <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
              Se Skatteverkets krav →
            </Link>
          </div>
          <div className="mt-4">
            <ProjectCounter />
          </div>

          <section className="mt-10 grid sm:grid-cols-3 gap-4">
            <Card icon={<QrCode className="h-5 w-5" />} title="QR-kod vid entrén">
              Skriv ut koden i A4, sätt upp den vid infarten och låt personalen skanna.
            </Card>
            <Card icon={<Zap className="h-5 w-5" />} title="Igång samma dag">
              Skapa projektet, skriv ut koden och börja registrera – ingen hårdvara behövs.
            </Card>
            <Card icon={<Wallet className="h-5 w-5" />} title="299 kr/mån per projekt">
              Obegränsat antal personer och underentreprenörer. Exkl. moms, ingen bindningstid.
            </Card>
          </section>

          <h2 className="text-2xl font-semibold mt-12">Vad är en elektronisk personalliggare för bygg?</h2>
          <p className="mt-3 text-muted-foreground">
            En personalliggare är en förteckning över alla som är verksamma på byggarbetsplatsen. I
            den elektroniska varianten registreras namn, personnummer och arbetsgivare tillsammans
            med tidpunkten då arbetet börjar och slutar – direkt i ett system istället för på papper.
            Syftet är att motverka svartarbete och att Skatteverket vid ett kontrollbesök snabbt ska
            kunna se vilka som befinner sig på platsen. Kravet gäller sedan 1 januari 2016 och en
            översikt av regelverket finns på vår sida om{" "}
            <Link to="/elektronisk-personalliggare" className="text-primary hover:underline">
              elektronisk personalliggare
            </Link>
            .
          </p>

          <h2 className="text-2xl font-semibold mt-10">När krävs elektronisk personalliggare på en byggarbetsplats?</h2>
          <p className="mt-3 text-muted-foreground">
            Skyldigheten gäller byggverksamhet där den sammanlagda kostnaden för bygget kan antas
            överstiga fyra prisbasbelopp. Byggherren ska anmäla byggarbetsplatsen till Skatteverket
            innan arbetet påbörjas, hålla liggaren tillgänglig på platsen och se till att den kan
            visas vid kontroll. Varje företag som utför arbete registrerar sin egen personal.
            Kontrollera alltid aktuella belopp och undantag hos Skatteverket, eftersom
            prisbasbeloppet ändras varje år.
          </p>
          <p className="mt-3 text-muted-foreground">
            Osäker på om just ditt projekt omfattas? Använd{" "}
            <Link to="/behover-jag-personalliggare" className="text-primary hover:underline">
              guiden Behöver jag personalliggare
            </Link>{" "}
            eller läs den mer detaljerade genomgången av{" "}
            <Link to="/personalliggare-bygg" className="text-primary hover:underline">
              personalliggare bygg
            </Link>
            .
          </p>

          <SkatteverketSource topic="construction" />

          <h2 className="text-2xl font-semibold mt-10">Hur fungerar en elektronisk personalliggare i byggbranschen?</h2>
          <p className="mt-3 text-muted-foreground">
            Rent praktiskt handlar det om tre delar: en identifiering av personen, en tidsstämpel vid
            ankomst och avgång, och en lagring som gör uppgifterna åtkomliga i efterhand. Lösningarna
            i branschen skiljer sig framför allt i hur identifieringen sker – med brickor och
            terminaler, med mobilen, eller med en kombination. Det viktiga är att registreringen sker
            i samband med att arbetet faktiskt börjar och slutar, och att inget fylls i i efterhand
            för någon annans räkning.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Registrera personal med mobilen</h2>
          <ol className="mt-3 space-y-3 list-decimal list-inside text-muted-foreground">
            <li><span className="text-foreground font-medium">Skapa projektet</span> — adress, byggherre och entreprenörer läggs in i webben.</li>
            <li><span className="text-foreground font-medium">Skriv ut QR-koden</span> i A4-format och sätt upp den vid entrén eller bodarna.</li>
            <li><span className="text-foreground font-medium">Personalen skannar</span> med mobilkameran, väljer språk och checkar in på några sekunder.</li>
            <li><span className="text-foreground font-medium">Utcheckning</span> sker på samma sätt, och kan ske automatiskt vid en bestämd tid per veckodag.</li>
            <li><span className="text-foreground font-medium">Kontroll</span> — se vilka som är inne live och exportera XML, Excel eller PDF vid besök.</li>
          </ol>

          <h2 className="text-2xl font-semibold mt-10">Måste byggföretag använda ID06?</h2>
          <p className="mt-3 text-muted-foreground">
            Nej. ID06 är ett branschsystem för legitimation och behörighet, inte ett lagkrav för
            personalliggaren. Lagen ställer krav på vilka uppgifter som ska registreras – inte på
            vilken teknik som används för att samla in dem. Många beställare kräver ID06 i sina
            avtal, och då gäller det parallellt med liggaren. Byggliggaren fungerar utan brickor och
            kortläsare, vilket förenklar när underentreprenörer kommer och går. Läs mer om{" "}
            <Link to="/personalliggare-rot-id06" className="text-primary hover:underline">
              ROT, ID06 och underentreprenörer
            </Link>
            .
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vad kostar en elektronisk personalliggare för bygg?</h2>
          <ul className="mt-3 space-y-2">
            <Row text="299 kr per månad och aktivt projekt (exkl. moms) — du betalar bara när projektet pågår" />
            <Row text="Obegränsat antal personer, företag och underentreprenörer ingår" />
            <Row text="Webb och app ingår i priset — inga extra licenser per användare" />
            <Row text="Ingen hårdvara, ingen installation och inga uppstartsavgifter" />
            <Row text="Ingen bindningstid — avaktivera projektet när bygget är klart" />
          </ul>
          <p className="mt-3 text-muted-foreground">
            Hela prisbilden finns på{" "}
            <Link to="/pris" className="text-primary hover:underline">
              prissidan
            </Link>
            , och i vår{" "}
            <Link to="/jamfor" className="text-primary hover:underline">
              jämförelse av personalliggare
            </Link>{" "}
            ser du hur kostnaden står sig mot andra leverantörer.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Elektronisk personalliggare jämfört med traditionell lösning</h2>
          <div className="mt-3 overflow-hidden rounded-lg border border-border">
            <table className="w-full text-base">
              <thead className="bg-surface">
                <tr>
                  <th className="text-left p-3 font-semibold">Moment</th>
                  <th className="text-left p-3 font-semibold">Papper / terminal</th>
                  <th className="text-left p-3 font-semibold">Byggliggaren</th>
                </tr>
              </thead>
              <tbody className="[&>tr]:border-t [&>tr]:border-border text-muted-foreground">
                <tr><td className="p-3 text-foreground">Komma igång</td><td className="p-3">Beställa hårdvara, installera</td><td className="p-3">Skriv ut QR-kod</td></tr>
                <tr><td className="p-3 text-foreground">Identifiering</td><td className="p-3">Bricka eller signatur</td><td className="p-3">Mobilen</td></tr>
                <tr><td className="p-3 text-foreground">Ny underentreprenör</td><td className="p-3">Nya brickor krävs</td><td className="p-3">Skannar samma kod</td></tr>
                <tr><td className="p-3 text-foreground">Vid kontroll</td><td className="p-3">Leta i pärm</td><td className="p-3">Visa i mobilen, exportera</td></tr>
                <tr><td className="p-3 text-foreground">Arkivering 2 år</td><td className="p-3">Manuell förvaring</td><td className="p-3">Sparas digitalt</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-muted-foreground">
            Vill du läsa mer om begreppen och vad som skiljer dem finns en genomgång av{" "}
            <Link to="/digital-personalliggare" className="text-primary hover:underline">
              digital personalliggare
            </Link>{" "}
            samt en översikt av regelverket under{" "}
            <Link to="/personalliggare" className="text-primary hover:underline">
              personalliggare
            </Link>
            .
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor om elektronisk personalliggare för bygg</h2>
          <div className="mt-4 space-y-4">
            {FAQ.map((f) => (
              <div key={f.q} className="border border-border rounded-lg bg-card p-4">
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-2 text-base text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>

          <p className="mt-10 text-muted-foreground">
            För byggföretag som vill läsa mer om digital administration av flera projekt, se vår sida
            om{" "}
            <Link to="/elektronisk-personalliggare-byggbranschen" className="text-primary hover:underline">
              elektronisk personalliggare för byggbranschen
            </Link>
            .
          </p>

          <div className="mt-10 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång på byggarbetsplatsen</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ditt första projekt på under fem minuter. Du betalar bara för aktiva projekt.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link to="/login" className="activate-pulse-self inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
                Starta ett projekt
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/funktion" className="text-sm font-medium text-primary hover:underline">
                Så fungerar det →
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
