import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, Users, LayoutGrid, ArrowRight, FileSpreadsheet } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";

const URL = "https://byggliggaren.com/elektronisk-personalliggare-byggbranschen";
const TITLE = "Elektronisk personalliggare för byggbranschen | Byggliggaren";
const DESC =
  "Elektronisk personalliggare för byggbranschen. Se hur byggföretag kan hantera personal, in- och utcheckning, projekt och personalliggare digitalt.";

export const Route = createFileRoute("/elektronisk-personalliggare-byggbranschen")({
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
            { "@type": "ListItem", position: 3, name: "Elektronisk personalliggare byggbranschen", item: URL },
          ],
        }),
      },
    ],
  }),
  component: ElektroniskPersonalliggareByggbranschenPage,
});

function ElektroniskPersonalliggareByggbranschenPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <Building2 className="h-3.5 w-3.5" />
            För byggföretag med ett eller flera projekt
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Elektronisk personalliggare för byggbranschen
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            För ett byggföretag är liggaren inte bara en lagpunkt – den är en del av den löpande
            administrationen. Den här sidan beskriver hur arbetet kan skötas digitalt: personal och
            underentreprenörer på flera projekt samtidigt, in- och utcheckning i mobilen, roller för
            platschef och byggherre, samt export när tid ska sammanställas eller kontroll sker.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <CtaPill to="/login" className="activate-pulse">Skapa konto</CtaPill>
            <Link to="/funktion" className="text-sm font-medium text-primary hover:underline">
              Se alla funktioner →
            </Link>
          </div>
          <div className="mt-4">
            <ProjectCounter />
          </div>

          <section className="mt-10 grid sm:grid-cols-3 gap-4">
            <Card icon={<LayoutGrid className="h-5 w-5" />} title="Flera projekt i ett konto">
              Samla alla pågående entreprenader och betala bara för de som är aktiva.
            </Card>
            <Card icon={<Users className="h-5 w-5" />} title="Roller och behörigheter">
              Bjud in platschef som medadministratör och byggherre med enbart visningsrätt.
            </Card>
            <Card icon={<FileSpreadsheet className="h-5 w-5" />} title="Underlag och export">
              Tidsammanställning per person och företag, med XML, Excel och PDF.
            </Card>
          </section>

          <h2 className="text-2xl font-semibold mt-12">Personalliggaren som del av företagets administration</h2>
          <p className="mt-3 text-muted-foreground">
            Ett byggföretag har sällan bara ett projekt. Nya entreprenader startar, andra avslutas, och
            personalen rör sig mellan arbetsplatserna. När liggaren sköts på papper eller i separata
            system per bygge blir uppföljningen tung: någon måste samla in, arkivera och leta fram
            uppgifter vid behov. Digital hantering innebär istället att varje projekt lever i samma
            konto, med samma inloggning och samma rutin oavsett hur många arbetsplatser som är
            igång. Grunderna i regelverket beskriver vi på sidan om{" "}
            <Link to="/elektronisk-personalliggare" className="text-primary hover:underline">
              elektronisk personalliggare
            </Link>
            .
          </p>

          <h2 className="text-2xl font-semibold mt-10">Hantera personal och underentreprenörer</h2>
          <ul className="mt-3 space-y-2">
            <Row text="Egen personal registreras av sig själv i mobilen — ingen manuell inmatning" />
            <Row text="Underentreprenörer läggs till löpande utan brickor eller nya konton" />
            <Row text="Företagsnamn och organisationsnummer följer med varje registrering" />
            <Row text="Se live vilka som är inne på respektive arbetsplats" />
          </ul>
          <p className="mt-3 text-muted-foreground">
            Praktiska detaljer kring vad som gäller ute på arbetsplatsen — anmälan, ansvar och
            kontroll — har vi samlat i guiden om{" "}
            <Link to="/elektronisk-personalliggare-bygg" className="text-primary hover:underline">
              elektronisk personalliggare på byggarbetsplats
            </Link>
            .
          </p>

          <h2 className="text-2xl font-semibold mt-10">Flera projekt samtidigt</h2>
          <p className="mt-3 text-muted-foreground">
            Varje entreprenad läggs upp som ett eget projekt med adress, byggherre, start- och
            slutdatum samt egen QR-kod. Projektlistan visar vad som är aktivt, vad som ännu inte
            aktiverats och vad som är avslutat, så att administrationen inte tappar överblicken när
            flera bygg pågår parallellt. Eftersom priset följer aktiva projekt betalar företaget bara
            för det som faktiskt är i drift.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Roller: platschef, administratör och byggherre</h2>
          <p className="mt-3 text-muted-foreground">
            Kontoägaren kan bjuda in medadministratörer som får hantera projektet fullt ut, till
            exempel platschef eller arbetsledare. Byggherre, beställare eller KMA-ansvarig kan i
            stället bjudas in med enbart visningsbehörighet – de ser närvaro och registreringar men
            kan inte ändra något. Det gör att ansvaret för liggaren kan delas utan att fler behöver
            egna abonnemang.
          </p>

          <SkatteverketSource topic="construction" />

          <h2 className="text-2xl font-semibold mt-10">Rutiner som minskar handpåläggningen</h2>
          <ol className="mt-3 space-y-3 list-decimal list-inside text-muted-foreground">
            <li><span className="text-foreground font-medium">Automatisk utcheckning</span> per veckodag och klockslag, så att glömda utcheckningar inte ligger kvar.</li>
            <li><span className="text-foreground font-medium">Platsinställningar</span> — välj om position ska registreras och inom vilken radie incheckning tillåts.</li>
            <li><span className="text-foreground font-medium">Notiser och påminnelser</span> när ett projekts slutdatum närmar sig.</li>
            <li><span className="text-foreground font-medium">Export</span> av tid per person, företag och period för attest eller fakturaunderlag.</li>
          </ol>

          <h2 className="text-2xl font-semibold mt-10">Kostnad och avtal för byggföretag</h2>
          <ul className="mt-3 space-y-2">
            <Row text="299 kr per månad och aktivt projekt (exkl. moms)" />
            <Row text="Obegränsat antal användare, företag och underentreprenörer" />
            <Row text="Webb och app ingår — inga licenser per anställd" />
            <Row text="Ingen bindningstid, ingen hårdvara och ingen installation" />
          </ul>
          <p className="mt-3 text-muted-foreground">
            Se detaljerna på{" "}
            <Link to="/pris" className="text-primary hover:underline">
              prissidan
            </Link>
            . Letar du efter en{" "}
            <Link to="/digital-personalliggare" className="text-primary hover:underline">
              digital personalliggare
            </Link>{" "}
            och vill jämföra alternativ finns vår{" "}
            <Link to="/jamfor" className="text-primary hover:underline">
              jämförelse av leverantörer
            </Link>
            , och en genomgång av regler specifikt för bygg under{" "}
            <Link to="/personalliggare-bygg" className="text-primary hover:underline">
              personalliggare bygg
            </Link>
            .
          </p>

          <div className="mt-10 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Testa med ert första projekt</h2>
            <p className="mt-2 text-muted-foreground">
              Lägg upp en entreprenad, bjud in platschefen och se hur registreringen fungerar i
              praktiken. Du betalar bara för aktiva projekt.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link to="/login" className="activate-pulse-self inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
                Skapa konto
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
                Skatteverkets krav →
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
