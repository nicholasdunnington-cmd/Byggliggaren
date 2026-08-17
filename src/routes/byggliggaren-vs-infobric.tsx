import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { VsTable, VsCta, VsFaq, type VsRow } from "@/components/VsComparison";

const TITLE = "Byggliggaren vs Infobric – jämför elektronisk personalliggare och pris 2026";
const DESC =
  "Byggliggaren vs Infobric Ease: jämför funktion och pris för elektronisk personalliggare 2026. QR-incheckning utan ID06-kort, 249 kr/mån per projekt exkl. moms, webb + app ingår.";
const URL = "https://byggliggaren.com/byggliggaren-vs-infobric";

export const Route = createFileRoute("/byggliggaren-vs-infobric")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      {
        name: "keywords",
        content:
          "byggliggaren vs infobric, infobric ease alternativ, elektronisk personalliggare pris, jämför personalliggare, personalliggare utan ID06, billig personalliggare bygg",
      },
      { property: "og:title", content: "Byggliggaren vs Infobric – funktion och pris jämfört" },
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
            { "@type": "ListItem", position: 2, name: "Byggliggaren vs Infobric", item: URL },
          ],
        }),
      },
    ],
  }),
  component: VsInfobricPage,
});

const ROWS: VsRow[] = [
  { feature: "Pris per aktivt projekt/mån", byggliggaren: "249 kr exkl. moms", other: "Publiceras inte öppet – offert/paketpris" },
  { feature: "Uppstartsavgift", byggliggaren: "0 kr", other: "Förekommer" },
  { feature: "Bindningstid", byggliggaren: "Ingen – avaktivera när du vill", other: "Vanligt med avtalsperiod" },
  { feature: "Pris per användare", byggliggaren: "0 kr – obegränsat ingår", other: "Kopplat till kort/licenser" },
  { feature: "Kräver ID06-kort eller kortläsare", byggliggaren: false, other: "Ja, i ID06-flödet" },
  { feature: "QR-incheckning i mobilen", byggliggaren: true, other: "Begränsat" },
  { feature: "Webb utan installation", byggliggaren: true, other: "Delvis" },
  { feature: "App ingår i priset", byggliggaren: "Ja (iOS + Android)", other: "Ja" },
  { feature: "Antal språk vid incheckning", byggliggaren: "22 språk", other: "Flera" },
  { feature: "Obegränsat antal underentreprenörer", byggliggaren: true, other: true },
  { feature: "XML-export i Skatteverkets format", byggliggaren: true, other: true },
  { feature: "Platsloggning vid incheckning", byggliggaren: "Ingår (valfri per projekt)", other: "Finns" },
  { feature: "Automatisk utcheckningskontroll", byggliggaren: "Ingår", other: "Finns" },
  { feature: "Igång på under fem minuter", byggliggaren: true, other: false },
];

function VsInfobricPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-4xl px-4 py-10 md:py-14">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Byggliggaren vs Infobric
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Två elektroniska personalliggare med olika utgångspunkt. Infobric Ease är byggt kring
            ID06-flödet och större byggprojekt med hårdvara på plats. Byggliggaren är byggt för små
            och medelstora entreprenader: QR-incheckning i mobilen, fast pris 249 kr/mån per aktivt
            projekt (exkl. moms) och ingen bindningstid.
          </p>

          <VsTable rows={ROWS} otherName="Infobric Ease" />

          <h2 className="text-2xl font-semibold mt-12">Skillnaden i korthet</h2>
          <p className="mt-3 text-muted-foreground">
            Infobric Ease passar projekt där byggherren redan kräver ID06-kort, kortläsare vid grind
            och integrationer mot större system. Kostnaden består då ofta av grundavgift plus
            tillägg per projekt och hårdvara. Byggliggaren tar bort hårdvaran helt: du sätter upp en
            QR-kod, arbetaren skannar med sin egen mobil och är registrerad på några sekunder.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Pris: vad betalar du faktiskt?</h2>
          <p className="mt-3 text-muted-foreground">
            Byggliggaren kostar 249 kr per månad och aktivt projekt exklusive moms. Obegränsat antal
            personer, obegränsat antal underentreprenörer, webbgränssnitt och app ingår. Infobric
            prissätter i paket och per offert, vilket gör att totalkostnaden beror på antal kort,
            hårdvara och avtalslängd.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Uppfyller båda Skatteverkets krav?</h2>
          <p className="mt-3 text-muted-foreground">
            Ja. Skatteverket kräver en elektronisk personalliggare där namn, personnummer,
            arbetsgivare och in-/utcheckningstid registreras och kan visas vid kontroll — inte ID06
            specifikt. Byggliggaren löser det kravet och exporterar i Skatteverkets XML-format.
            Skatteverket godkänner eller certifierar inga leverantörer.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor</h2>
          <div className="mt-4 space-y-5">
            <VsFaq
              q="Är Byggliggaren ett alternativ till Infobric Ease?"
              a="Ja, för projekt där ID06-hårdvara inte krävs. Behöver byggherren fysiska kort och läsare vid grind är Infobrics upplägg bättre anpassat."
            />
            <VsFaq
              q="Kan vi använda Byggliggaren parallellt med ID06?"
              a="Ja. ID06 är en branschstandard som byggherren kan kräva kontraktsmässigt. Byggliggaren sköter lagkravet på elektronisk personalliggare oavsett."
            />
            <VsFaq
              q="Vad kostar det att byta?"
              a="Ingenting hos oss: du skapar projektet, skriver ut QR-koden och kör. Ingen uppstartsavgift och ingen bindningstid."
            />
          </div>

          <VsCta />

          <p className="mt-8 text-sm text-muted-foreground">
            Se även:{" "}
            <Link to="/byggliggaren-vs-eliggaren" className="text-primary hover:underline">
              Byggliggaren vs E-liggaren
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
