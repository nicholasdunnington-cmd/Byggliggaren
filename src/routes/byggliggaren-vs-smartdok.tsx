import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { VsTable, VsCta, VsFaq, type VsRow } from "@/components/VsComparison";

const TITLE = "Byggliggaren vs SmartDok – elektronisk personalliggare, funktion och pris 2026";
const DESC =
  "Byggliggaren vs SmartDok: jämför funktion och pris för elektronisk personalliggare 2026. Fast pris 249 kr/mån per aktivt projekt exkl. moms, QR-incheckning och webb + app ingår.";
const URL = "https://byggliggaren.com/byggliggaren-vs-smartdok";

export const Route = createFileRoute("/byggliggaren-vs-smartdok")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      {
        name: "keywords",
        content:
          "byggliggaren vs smartdok, smartdok alternativ, elektronisk personalliggare pris, personalliggare med tidrapportering, jämför personalliggare 2026",
      },
      { property: "og:title", content: "Byggliggaren vs SmartDok – funktion och pris jämfört" },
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
            { "@type": "ListItem", position: 2, name: "Byggliggaren vs SmartDok", item: URL },
          ],
        }),
      },
    ],
  }),
  component: VsSmartdokPage,
});

const ROWS: VsRow[] = [
  { feature: "Pris per aktivt projekt/mån", byggliggaren: "249 kr exkl. moms", other: "Licens per användare/mån" },
  { feature: "Prismodell", byggliggaren: "Per aktivt projekt", other: "Per anställd" },
  { feature: "Uppstartsavgift", byggliggaren: "0 kr", other: "Förekommer" },
  { feature: "Bindningstid", byggliggaren: "Ingen", other: "Vanligen avtalsperiod" },
  { feature: "Fokus", byggliggaren: "Personalliggare för bygg", other: "Bred bygg- och fältplattform" },
  { feature: "Tidrapportering och avvikelser", byggliggaren: "Timmar + export", other: "Omfattande modulpaket" },
  { feature: "QR-incheckning utan app-installation", byggliggaren: true, other: false },
  { feature: "App ingår i priset", byggliggaren: "Ja (iOS + Android)", other: "Ja, appbaserat" },
  { feature: "Antal språk vid incheckning", byggliggaren: "22 språk", other: "Färre" },
  { feature: "Obegränsat antal personer", byggliggaren: true, other: "Per licens" },
  { feature: "XML-export i Skatteverkets format", byggliggaren: true, other: true },
  { feature: "Platsloggning vid incheckning", byggliggaren: "Ingår (valfri per projekt)", other: "Finns" },
  { feature: "Igång på under fem minuter", byggliggaren: true, other: "Kräver uppsättning" },
];

function VsSmartdokPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-4xl px-4 py-10 md:py-14">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Byggliggaren vs SmartDok
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            SmartDok är en bred plattform för tidrapportering, dokumentation och HMS där
            personalliggare är en del av helheten. Byggliggaren gör en sak: elektronisk
            personalliggare som möter Skatteverkets krav — 249 kr/mån per aktivt projekt exkl. moms,
            QR-incheckning i mobilen och ingen bindningstid.
          </p>

          <VsTable rows={ROWS} otherName="SmartDok" />

          <h2 className="text-2xl font-semibold mt-12">Per anställd eller per projekt?</h2>
          <p className="mt-3 text-muted-foreground">
            Plattformar som SmartDok licensieras normalt per anställd, vilket passar företag som vill
            digitalisera hela arbetsflödet. Byggliggaren tar i stället 249 kr per aktivt projekt och
            månad exklusive moms, oavsett hur många som checkar in. För byggföretag med varierande
            arbetslag och underentreprenörer blir totalkostnaden ofta betydligt lägre och lättare att
            förutse.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vad Byggliggaren gör bra</h2>
          <p className="mt-3 text-muted-foreground">
            Incheckning på tre sekunder via QR utan app-installation, obegränsat antal
            underentreprenörer i samma liggare, utskriftsklar QR-affisch i A4, historik med timmar,
            XML-export till Skatteverket och valfri platsloggning per projekt. Allt ingår i priset —
            inga tilläggsmoduler.
          </p>

          <h2 className="text-2xl font-semibold mt-10">När passar SmartDok bättre?</h2>
          <p className="mt-3 text-muted-foreground">
            Om du behöver en sammanhållen plattform för avvikelser, checklistor, maskiner, HMS och
            löneunderlag för hela företaget — inte bara personalliggaren — är en bredare
            fältplattform ett rimligare val.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor</h2>
          <div className="mt-4 space-y-5">
            <VsFaq
              q="Kan jag använda Byggliggaren tillsammans med ett annat system?"
              a="Ja. Många kör personalliggaren hos oss och tidrapportering eller löneunderlag i sitt befintliga system — timmar kan exporteras."
            />
            <VsFaq
              q="Vad kostar det per anställd?"
              a="Ingenting. Priset är 249 kr per månad och aktivt projekt exklusive moms, med obegränsat antal personer och företag."
            />
            <VsFaq
              q="Uppfyller Byggliggaren Skatteverkets krav?"
              a="Ja, verktyget löser lagkravet på elektronisk personalliggare med löpande registrering och XML-export. Skatteverket godkänner inte enskilda leverantörer."
            />
          </div>

          <VsCta />

          <p className="mt-8 text-sm text-muted-foreground">
            Se även:{" "}
            <Link to="/byggliggaren-vs-infobric" className="text-primary hover:underline">
              Byggliggaren vs Infobric
            </Link>
            {" · "}
            <Link to="/byggliggaren-vs-eliggaren" className="text-primary hover:underline">
              Byggliggaren vs E-liggaren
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
