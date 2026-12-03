import { createFileRoute, notFound } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { MarketingCheck } from "@/components/MarketingCheck";
import { QuickStartSignup } from "@/components/QuickStartSignup";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { getSiteBrand } from "@/lib/site-brand";
import renovationImage from "@/assets/fastighetsbolag-renovering.jpg";

const TITLE = "Personalliggare för fastighetsbolag | Byggliggaren";
const DESCRIPTION = "Personalliggare och arbetsmiljöplan i samma QR-kod, med överblick över hela projektportföljen. 299 kr/mån per projekt exkl. moms. Offert för upphandling.";
const benefits = [
  { title: "Närvaro utan extra utrustning", text: "Personalen checkar in och ut med sin egen mobil via en QR-kod på plats. Ni slipper köpa in kortläsare eller annan särskild utrustning. En utskriven QR-skylt vid arbetsplatsens ingång gör registreringen tillgänglig för både egna medarbetare och entreprenörer." },
  { title: "Underlag för er uppföljning", text: "Se vilka som är incheckade i respektive projekt och följ närvaron över tid. Hämta en avidentifierad PDF med antal personer per dag och timme, exempelvis inför dialog med Byggnads. Den samlade rapporten visar inte enskilda personers namn eller personnummer." },
  { title: "Redo vid en kontroll", text: "Den elektroniska personalliggaren möter Skatteverkets krav och kan visas direkt på arbetsplatsen vid en oanmäld kontroll. Kontrollunderlaget är separat från den avidentifierade sammanställningen och innehåller de person- och företagsuppgifter som har registrerats i projektet." },
];
const portfolio = [
  { title: "Överblick över hela projektportföljen", text: "Som fastighetschef ser du alla era projekt på ett ställe och vilka som har aktiv personalliggare. I varje projekt syns vem som är incheckad, om arbetsmiljöplanen är uppladdad och hur många som har godkänt den." },
  { title: "Godkänd plan före incheckning", text: "Slå på kravet per projekt så kan ingen checka in innan planen är godkänd. Arbetsmiljöplanen hanteras i tillägget Arbetsmiljö & Entreprenaddagbok, 229 kr/mån per projekt exkl. moms. Där ingår också digital skyddsrond med protokoll och entreprenaddagbok med dagsrapporter, bilder och PDF." },
  { title: "Underlag vid Arbetsmiljöverkets inspektion", text: "Ladda ner en godkännanderapport med gällande plan och vilka personer och företag som har godkänt den, med exakt tidpunkt. Ansvaret för planens innehåll och arbetsmiljön på plats ligger kvar hos byggherren och BAS-P/BAS-U." },
];
const security = [
  { title: "Dataskydd enligt GDPR", text: "Uppgifterna lagras inom EU och krypteras både under överföring och i vila. De säljs aldrig vidare och är endast åtkomliga för behöriga i respektive projekt." },
  { title: "Certifierad datacenterdrift", text: "Tjänsten driftas i europeiska datacenter hos leverantörer certifierade enligt ISO 27001 och SOC 2." },
  { title: "Skalar med er verksamhet", text: "Kapaciteten växer med antalet projekt och arbetsplatser, så tjänsten fungerar lika bra för ett projekt som för hela fastighetsbeståndet." },
  { title: "Säkra betalningar", text: "Betalningar hanteras av Stripe, certifierad enligt PCI DSS Level 1. Byggliggaren lagrar aldrig kortuppgifter." },
];

export const Route = createFileRoute("/fastighetsbolag")({
  loader: () => {
    if (getSiteBrand() !== "byggliggaren") throw notFound();
    return null;
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "https://byggliggaren.com/fastighetsbolag" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/fastighetsbolag" }],
  }),
  component: PropertyCompaniesPage,
});

function PropertyCompaniesPage() {
  return (
    <div className="property-company-page min-h-screen bg-background">
      <MarketingHeader />
      <main>
        <section className="relative h-[280px] sm:h-[440px] overflow-hidden" aria-labelledby="property-title">
          <img src={renovationImage} width={1536} height={1024} fetchPriority="high" alt="Renovering av ett flerbostadshus med byggställningar och personal på arbetsplatsen" className="absolute inset-0 h-full w-full object-cover object-[40%_40%] sm:object-center" />
          <div className="absolute inset-x-0 bottom-0 bg-property-hero-backdrop text-property-hero-foreground">
            <div className="mx-auto max-w-6xl px-5 py-5 sm:py-7">
              <h1 id="property-title" className="max-w-3xl text-[28px] font-semibold leading-tight tracking-normal sm:text-4xl">Personalliggare för fastighetsbolag</h1>
              <p className="mt-2 max-w-2xl text-sm sm:text-base">Överblick över närvaron vid renovering, stambyten och nyproduktion.</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-9 sm:py-12" aria-labelledby="overview-title">
          <h2 id="overview-title" className="text-2xl font-semibold tracking-normal">Enklare närvarouppföljning i era byggprojekt</h2>
          <p className="mt-3 max-w-3xl text-muted-foreground">För er som förvaltar och utvecklar bostäder och fastigheter. Samla projektens personalliggare på ett ställe, oavsett om arbetet gäller ett stambyte, en större renovering eller nyproduktion. Ni får en tydlig överblick utan att behöva hantera registreringen manuellt.</p>
          <ul className="mt-8 grid gap-7 sm:grid-cols-3">
            {benefits.map(({ title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <MarketingCheck size="md" />
                <div><h3 className="font-semibold tracking-normal">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-border" aria-labelledby="two-in-one-title">
          <div className="mx-auto max-w-6xl px-5 py-9 sm:py-12">
            <h2 id="two-in-one-title" className="text-xl font-semibold tracking-normal">Personalliggare och arbetsmiljöplan i samma QR-kod</h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">Ersätt pärmen i byggboden. När någon checkar in första gången öppnas projektets arbetsmiljöplan i mobilen och personen bekräftar att den har tagit del av planen. Godkännandet sparas med namn, företag, tidpunkt och planversion. Byts planen ut godkänner alla den nya versionen vid nästa incheckning.</p>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2">
              {portfolio.map(({ title, text }) => (
                <li key={title} className="flex items-start gap-3">
                  <MarketingCheck />
                  <div><h3 className="text-sm font-semibold tracking-normal">{title}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-y border-border bg-surface">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-9 sm:grid-cols-2 sm:gap-16 sm:py-12">
            <div>
              <h2 className="text-xl font-semibold tracking-normal">Snabb aktivering direkt i mobilen</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Lägg upp, betala och aktivera projektet på några minuter från telefonen. Gör inställningar, bjud in kollegor och entreprenörer och hämta QR-skylten för utskrift. Ni behöver inte sitta vid en dator för att förbereda arbetsplatsen.</p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Har projektet ett senare startdatum kan ni aktivera redan nu och förbereda allt inför byggstart. Den betalda perioden räknas från projektets startdatum, inte från förberedelsedagen. Inloggning krävs för att administrera projektet.</p>
            </div>
            <div>
              <h2 className="text-xl font-semibold tracking-normal">Tydligt pris per projekt</h2>
              <p className="mt-3"><span className="text-3xl font-semibold">299 kr</span><span className="ml-2 text-muted-foreground">/ månad och projekt</span></p>
              <p className="mt-1 text-sm text-muted-foreground">Exklusive moms</p>
              <ul className="mt-5 space-y-3 text-sm">
                {["Ingen bindningstid eller startavgift", "Förbered i förväg – betala för den aktiva tiden", "Avsluta när projektet är färdigställt"].map((text) => <li key={text} className="flex gap-3"><MarketingCheck /><span>{text}</span></li>)}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-9 sm:py-12">
          <h2 className="text-xl font-semibold tracking-normal">Stöd för ert byggherreansvar</h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">När reglerna om personalliggare gäller ansvarar byggherren för att anmäla byggarbetsplatsen till Skatteverket och tillhandahålla utrustning för en elektronisk personalliggare. Varje entreprenör ansvarar för att registrera sin personal. Byggliggaren ger er ett praktiskt verktyg för hanteringen och underlag för uppföljning. Vilka skyldigheter som gäller för just ert arbete och eventuella undantag framgår av Skatteverkets regler.</p>
          <SkatteverketSource topic="developer" />
        </section>

        <section className="border-t border-border bg-surface" aria-labelledby="security-title">
          <div className="mx-auto max-w-6xl px-5 py-9 sm:py-12">
            <h2 id="security-title" className="text-xl font-semibold tracking-normal">Säkerhet, dataskydd och stabil drift</h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">Tjänsten är byggd för att hantera många projekt och arbetsplatser samtidigt, med samma skydd för uppgifterna oavsett omfattning.</p>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2">
              {security.map(({ title, text }) => (
                <li key={title} className="flex items-start gap-3">
                  <MarketingCheck />
                  <div><h3 className="text-sm font-semibold tracking-normal">{title}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-border" aria-labelledby="quote-title">
          <div className="mx-auto max-w-6xl px-5 py-9 sm:py-12">
            <h2 id="quote-title" className="text-xl font-semibold tracking-normal">Offert för större upphandling</h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">Ska ni använda Byggliggaren i många projekt eller i en upphandling? Mejla oss så tar vi fram en offert för er projektportfölj.</p>
            <a href="mailto:info@byggliggaren.com?subject=Offert%20f%C3%B6r%20upphandling" className="mt-4 inline-block font-medium underline underline-offset-2">info@byggliggaren.com</a>
          </div>
        </section>

        <section className="hidden border-t border-border bg-surface md:block">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-10 px-5 py-7">
            <div><h2 className="text-xl font-semibold tracking-normal">Kom igång med Byggliggaren</h2><p className="mt-2 text-sm text-muted-foreground">Inga kortuppgifter krävs för att komma igång · Klar på under 1 minut</p></div>
            <div className="w-full max-w-sm"><QuickStartSignup compact /></div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}