import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { VsTable, VsCta, VsFaq, type VsRow } from "@/components/VsComparison";

const TITLE = "Byggliggaren vs E-liggaren – elektronisk personalliggare, funktion och pris 2026";
const DESC =
  "Byggliggaren vs E-liggaren: jämför funktion och pris för elektronisk personalliggare 2026. QR-incheckning i mobilen, 249 kr/mån per aktivt projekt exkl. moms, webb + app ingår.";
const URL = "https://byggliggaren.com/byggliggaren-vs-eliggaren";

export const Route = createFileRoute("/byggliggaren-vs-eliggaren")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      {
        name: "keywords",
        content:
          "byggliggaren vs e-liggaren, e-liggaren alternativ, elektronisk personalliggare pris, jämför personalliggare 2026, personalliggare app, personalliggare utan bindningstid",
      },
      { property: "og:title", content: "Byggliggaren vs E-liggaren – funktion och pris jämfört" },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Jämför personalliggare", item: "https://byggliggaren.com/jamfor" },
            { "@type": "ListItem", position: 2, name: "Byggliggaren vs E-liggaren", item: URL },
          ],
        }),
      },
    ],
  }),
  component: VsEliggarenPage,
});

const ROWS: VsRow[] = [
  { feature: "Pris per aktivt projekt/mån", byggliggaren: "249 kr exkl. moms", other: "Abonnemang per företag/projekt – se leverantör" },
  { feature: "Uppstartsavgift", byggliggaren: "0 kr", other: "Varierar" },
  { feature: "Bindningstid", byggliggaren: "Ingen", other: "Vanligen månads- eller årsavtal" },
  { feature: "Betala bara för aktiva projekt", byggliggaren: true, other: "Varierar" },
  { feature: "Pris per användare", byggliggaren: "0 kr – obegränsat ingår", other: "Kan tillkomma per person" },
  { feature: "QR-incheckning utan app-installation", byggliggaren: true, other: "Finns" },
  { feature: "App ingår i priset", byggliggaren: "Ja (iOS + Android)", other: "Finns" },
  { feature: "Antal språk vid incheckning", byggliggaren: "22 språk", other: "Färre" },
  { feature: "Obegränsat antal underentreprenörer", byggliggaren: true, other: "Varierar" },
  { feature: "XML-export i Skatteverkets format", byggliggaren: true, other: true },
  { feature: "Platsloggning vid incheckning", byggliggaren: "Ingår (valfri per projekt)", other: "Varierar" },
  { feature: "Automatisk utcheckningskontroll", byggliggaren: "Ingår", other: "Varierar" },
  { feature: "Utskriftsklar QR-affisch i A4", byggliggaren: true, other: "Varierar" },
  { feature: "Igång på under fem minuter", byggliggaren: true, other: "Varierar" },
];

function VsEliggarenPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-4xl px-4 py-10 md:py-14">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Byggliggaren vs E-liggaren
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Både Byggliggaren och E-liggaren är elektroniska personalliggare som uppfyller
            Skatteverkets krav. Den stora skillnaden ligger i prismodell och hur snabbt du är igång:
            Byggliggaren kostar 249 kr/mån per aktivt projekt exkl. moms, utan uppstartsavgift och
            utan bindningstid — och du betalar aldrig för projekt som ligger vilande.
          </p>

          <VsTable rows={ROWS} otherName="E-liggaren" />

          <h2 className="text-2xl font-semibold mt-12">Prismodellen är den viktigaste skillnaden</h2>
          <p className="mt-3 text-muted-foreground">
            Många personalliggartjänster prissätts per företag eller per anställd, vilket blir dyrt
            när arbetslaget växlar mellan projekt. Byggliggaren tar 249 kr per månad och aktivt
            projekt exklusive moms — obegränsat antal personer och underentreprenörer ingår. Är
            projektet klart avaktiverar du det och slutar betala.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Incheckning i praktiken</h2>
          <p className="mt-3 text-muted-foreground">
            QR-koden skrivs ut i A4 och sätts vid infarten eller i bodkontoret. Arbetaren skannar med
            mobilkameran, väljer sitt företag, fyller i uppgifterna första gången och checkar in.
            Nästa gång går det på några sekunder. Incheckningen finns på 22 språk — bland annat
            polska, litauiska, tyska, engelska och ukrainska.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Kraven från Skatteverket</h2>
          <p className="mt-3 text-muted-foreground">
            Personalliggare krävs på byggarbetsplatser där byggkostnaden överstiger fyra
            prisbasbelopp. Liggaren ska vara elektronisk, uppdateras löpande och kunna visas på plats
            vid kontroll. Byggliggaren löser kravet och har XML-export i Skatteverkets format.
            Skatteverket godkänner inte enskilda leverantörer.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor</h2>
          <div className="mt-4 space-y-5">
            <VsFaq
              q="Kan jag flytta mina arbetare från ett annat system?"
              a="Ja. I Byggliggaren kan du hämta företag och arbetare från dina tidigare projekt, och nya arbetare registrerar sig själva vid första incheckningen."
            />
            <VsFaq
              q="Behöver arbetarna ladda ner en app?"
              a="Nej. Allt fungerar direkt i mobilens webbläsare. Vill du ändå ha appen på hemskärmen ingår den i priset."
            />
            <VsFaq
              q="Vad händer när projektet är slut?"
              a="Du avaktiverar projektet och slutar betala. Historiken finns kvar och kan exporteras."
            />
          </div>

          <VsCta />

          <p className="mt-8 text-sm text-muted-foreground">
            Se även:{" "}
            <Link to="/byggliggaren-vs-infobric" className="text-primary hover:underline">
              Byggliggaren vs Infobric
            </Link>
            {" · "}
            <Link to="/byggliggaren-vs-smartdok" className="text-primary hover:underline">
              Byggliggaren vs SmartDok
            </Link>
            {" · "}
            <Link to="/personalliggare-tjanster" className="text-primary hover:underline">
              De 10 vanligaste personalliggartjänsterna
            </Link>
          </p>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
