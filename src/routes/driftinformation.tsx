import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";
import { getIsEntreprenadkollSite } from "@/lib/entreprenadkoll-site";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { AppLegalBar } from "@/components/AppLegalBar";

export const Route = createFileRoute("/driftinformation")({
  beforeLoad: () => {
    if (getSiteBrand() !== "byggliggaren" || getIsEntreprenadkollSite()) throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Information om drift och lagring | Byggliggaren" },
      { name: "description", content: "Byggliggarens driftleverantör, databasregion och dataskyddsinformation." },
      { name: "robots", content: "noindex, follow" },
      { property: "og:title", content: "Information om drift och lagring | Byggliggaren" },
      { property: "og:description", content: "Öppen information om Byggliggarens drift och datalagring." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/driftinformation" }],
  }),
  component: DriftInformation,
});

function DriftInformation() {
  return <div className="min-h-screen flex flex-col bg-background text-foreground">
    <AppLegalBar />
    <div className="legal-web-header"><MarketingHeader /></div>
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 space-y-5">
      <h1 className="text-3xl font-semibold tracking-tight">Information om drift och lagring</h1>
      <p className="text-sm text-muted-foreground">Byggliggaren · Uppdaterad 31 december 2026</p>
      <h2 className="text-xl font-semibold">Leverantör och databasregion</h2>
      <p>Lovable Cloud används för drift, konton, databas och lagring samt plattformens systemmejl. Leverantören är Lovable Labs Sweden AB. Behandlingen omfattar de konto- och projektuppgifter som behövs för dessa funktioner, inklusive personalliggaren och valda dokument.</p>
      <p>Byggliggarens databas ligger i Irland, inom EU (eu-west-1). Detta är databasens region, inte ett löfte om att varje drift-, e-post- eller AI-tjänst behandlar alla uppgifter enbart i Irland eller EU.</p>
      <p>Lovables egna underleverantörer och behandling beskrivs i <a href="https://lovable.dev/subprocessors" className="underline">förteckningen över underbiträden</a>, <a href="https://lovable.dev/data-processing-agreement" className="underline">biträdesavtalet</a> och <a href="https://lovable.dev/privacy" className="underline">integritetspolicyn</a>. Förteckningssidan länkar vidare till Lovables Trust Center.</p>
      <h2 className="text-xl font-semibold">Besöksstatistik och driftcookie</h2>
      <p>Lovables grundläggande besöksstatistik räknar sidbesök, tid på sidan, sidladdning och fel oavsett ditt val i cookierutan. Den använder inga cookies, lagrar inget på din enhet, behåller inte IP-adresser och identifierar inte besökare. Den registrerar även var besök kommer från, land, webbläsare, operativsystem och enhetstyp. Klick registreras enligt ditt samtycke där vi frågar först; en Global Privacy Control-signal stoppar klickmätningen. Detaljer sparas i 90 dagar och dagliga sammanställningar i ett år. Lovable samlar in dessa uppgifter åt oss; deras integritetspolicy beskriver behandlingen.</p>
      <p>Driftleverantören sätter en strikt nödvändig cookie som ser till att sidor du laddar kommer från samma version av webbplatsen. Den innehåller ingen information om dig och upphör inom sju dagar.</p>
      <p>Byggliggaren har även egen besöksstatistik och samtyckesstyrd Google-mätning. Dessa är separata från Lovables grundstatistik och beskrivs i <Link to="/gdpr" className="underline">integritetspolicyn</Link>.</p>
      <p>Den här sidan är öppet tillgänglig men märkt noindex för sökmotorer. Noindex är inte ett åtkomstskydd.</p>
      <Link to="/terms" hash="underbitraden" className="inline-block underline underline-offset-2">Till förteckningen över underbiträden</Link>
    </main>
    <div className="app-web-only"><MarketingFooter /></div>
  </div>;
}