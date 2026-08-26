import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Droplets, ShieldCheck } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";

const FAQ = [
  {
    q: "Krävs personalliggare vid stambyte?",
    a: "Ja, i praktiken nästan alltid. Ett stambyte i en flerbostadsfastighet drivs av en bostadsrättsförening eller fastighetsägare i näringsverksamhet och kostar långt över fyra prisbasbelopp (236 800 kr år 2026). Då ska det finnas elektronisk personalliggare och alla på plats – rörmokare, plattsättare, elektriker – ska registreras.",
  },
  {
    q: "Behövs personalliggare vid en badrumsrenovering?",
    a: "Det beror på byggherren och beloppet. En privatperson som renoverar badrummet i sin egen bostad omfattas normalt inte. Är beställaren en förening, ett företag eller ett dödsbo, och den totala byggkostnaden överstiger fyra prisbasbelopp, gäller kravet. Många badrumsprojekt ligger precis kring den gränsen, så räkna på hela entreprenaden inklusive el, kakel och material.",
  },
  {
    q: "Gäller det vid akut jour och rörläckage?",
    a: "Akut felavhjälpning i en färdig byggnad är inte byggverksamhet på en byggarbetsplats och kräver ingen liggare. Går du däremot in på ett pågående projekt som redan har personalliggare ska du checka in, även om jourbesöket bara tar 20 minuter.",
  },
  {
    q: "Hur lägger jag snabbt till en underentreprenör i liggaren?",
    a: "Du behöver inte lägga till någon i förväg. Plattsättaren eller elektrikern skannar projektets QR-kod, anger namn, personnummer och sitt företag vid första incheckningen och finns därefter i liggaren. Obegränsat antal personer och företag ingår i priset per projekt.",
  },
  {
    q: "Vi har fem småjobb igång parallellt – behöver vi fem liggare?",
    a: "Ja, en liggare per byggarbetsplats är vad Skatteverket kräver. I Byggliggaren skapar du ett projekt per adress och betalar 299 kr/mån exkl. moms bara för de projekt som faktiskt är aktiva. Avslutade jobb arkiveras och kostar inget.",
  },
];

export const Route = createFileRoute("/personalliggare-vvs")({
  head: () => ({
    meta: [
      { title: "Personalliggare för VVS-företag – digital & enkel | Byggliggaren" },
      {
        name: "description",
        content:
          "Personalliggare för VVS-företag vid stambyte och badrumsrenovering. QR-incheckning i mobilen, inget ID06-krav. 299 kr/mån per aktivt projekt exkl. moms.",
      },
      { property: "og:title", content: "Personalliggare för VVS-företag – stambyte och badrum" },
      {
        property: "og:description",
        content:
          "Digital personalliggare för VVS: lägg till underentreprenörer direkt via QR-kod och håll ordning på flera parallella jobb. 299 kr/mån per aktivt projekt.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-vvs" },
      { property: "og:type", content: "article" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-vvs" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Hem", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Personalliggare bygg", item: "https://byggliggaren.com/personalliggare-bygg" },
            { "@type": "ListItem", position: 3, name: "VVS", item: "https://byggliggaren.com/personalliggare-vvs" },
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
  component: VvsPage,
});

function VvsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <Breadcrumbs
            items={[
              { label: "Hem", to: "/" },
              { label: "Personalliggare bygg", to: "/personalliggare-bygg" },
              { label: "VVS" },
            ]}
          />

          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <Droplets className="h-3.5 w-3.5" />
            För VVS-företag och rörfirmor
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare för VVS-företag
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            VVS-jobb ligger ofta precis på gränsen: ett badrum för 180 000 kr är under fyra prisbasbelopp,
            men blir det ett stambyte eller en totalrenovering passeras gränsen direkt. Byggliggaren låter
            dig starta en liggare för det enskilda projektet samma dag som det behövs – och lägga till
            plattsättare, elektriker och andra underentreprenörer utan att någon behöver kort eller app.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <CtaPill to="/login">Skapa projekt – 299 kr/mån exkl. moms</CtaPill>
            <Link to="/personalliggare-bygg" className="text-sm font-medium text-primary hover:underline">
              Läs hela guiden om personalliggare för bygg →
            </Link>
          </div>
          <div className="mt-4">
            <ProjectCounter />
          </div>

          <h2 className="text-2xl font-semibold mt-12">Badrum, stambyte och gränsen på fyra prisbasbelopp</h2>
          <p className="mt-3 text-muted-foreground">
            Gränsen räknas på den totala byggkostnaden för projektet – inte på din del av det. Det är därför
            VVS-branschen så ofta hamnar i gränslandet: dina 150 000 kr i rörarbete blir del av en
            entreprenad på 600 000 kr så snart kakel, el och snickeri räknas in.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="Stambyte i flerbostadshus – nästan alltid över gränsen och alltid näringsverksamhet" />
            <Row text="Badrumsrenovering för förening eller företag – räkna på hela entreprenaden" />
            <Row text="Värmepump, vattenburen värme och kulvertarbete i näringsfastighet" />
            <Row text="Nyproduktion och tillbyggnad där du är UE till en totalentreprenör" />
          </ul>
          <p className="mt-3 text-muted-foreground">
            Osäker på ditt fall? Läs{" "}
            <Link to="/krav" className="text-primary underline underline-offset-2 hover:opacity-80">
              Skatteverkets krav
            </Link>{" "}
            eller gör{" "}
            <Link to="/behover-jag-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">
              beslutsguiden
            </Link>.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Lägg till underentreprenörer på plats – utan förarbete</h2>
          <p className="mt-3 text-muted-foreground">
            I ett stambyte roterar yrkesgrupperna trappuppgång för trappuppgång. Du vet sällan på måndagen
            exakt vilka som står i porten på torsdagen. Därför kräver Byggliggaren ingen förberedd
            användarlista: den som kommer skannar QR-koden, fyller i namn, personnummer och arbetsgivare, och
            är registrerad i liggaren. Obegränsat antal personer och företag ingår per projekt, så en extra
            plattsättare kostar aldrig något extra.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Flera småjobb parallellt – ett projekt per liggare</h2>
          <p className="mt-3 text-muted-foreground">
            En rörfirma kan ha ett stambyte, två badrum och en villainstallation igång samtidigt. Varje adress
            är ett eget projekt med egen QR-kod och egen liggare i Byggliggaren, och du betalar bara för de
            projekt som är aktiva just den månaden. Avslutade jobb arkiveras med tiderna kvar, så du kan visa
            upp historik vid en kontroll utan att betala för gamla projekt.
          </p>
          <p className="mt-3 text-muted-foreground">
            Se{" "}
            <Link to="/pris" className="text-primary underline underline-offset-2 hover:opacity-80">
              priset
            </Link>{" "}
            eller{" "}
            <Link to="/jamfor" className="text-primary underline underline-offset-2 hover:opacity-80">
              jämför med andra system
            </Link>.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor från VVS-branschen</h2>
          <div className="mt-4 space-y-4">
            {FAQ.map((f) => (
              <div key={f.q} className="border border-border rounded-lg bg-card p-4">
                <h3 className="font-semibold text-base">{f.q}</h3>
                <p className="mt-2 text-base text-muted-foreground leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Starta liggaren för nästa VVS-projekt
            </h2>
            <p className="mt-2 text-muted-foreground">
              Klart på fem minuter: skapa projektet, skriv ut QR-koden och låt alla checka in. Ingen
              bindningstid.
            </p>
            <div className="mt-4">
              <CtaPill to="/login">Skapa projekt – 299 kr/mån exkl. moms</CtaPill>
            </div>
          </div>

          <div className="mt-10 text-sm text-muted-foreground">
            Andra branscher:{" "}
            <Link to="/personalliggare-elektriker" className="text-primary hover:underline">Elektriker</Link>{" · "}
            <Link to="/personalliggare-anlaggning" className="text-primary hover:underline">Anläggning</Link>{" · "}
            <Link to="/personalliggare-rot-id06" className="text-primary hover:underline">ROT och underentreprenörer</Link>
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
      <Check className="h-4 w-4 text-success shrink-0 mt-0.5" />
      <span>{text}</span>
    </li>
  );
}
