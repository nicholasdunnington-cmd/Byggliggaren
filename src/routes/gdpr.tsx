import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { PizzaHeader, PizzaFooter } from "@/components/pizza/PizzaLanding";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLanding";
import { BrandedLegal } from "@/components/pizza/BrandedLegal";
import { getSiteBrand } from "@/lib/site-brand";
import { useAppMode } from "@/lib/app-mode";
import { AppLegalBar } from "@/components/AppLegalBar";
import { EkLegalPage, ekLegalHead } from "@/components/entreprenadkoll/EkLegalPage";
import { getIsEntreprenadkollLegalSite } from "@/lib/entreprenadkoll-site";

export const Route = createFileRoute("/gdpr")({
  validateSearch: (search: Record<string, unknown>): { site?: string } => typeof search["site"] === "string" ? { site: search["site"] } : {},
  loaderDeps: ({ search }) => ({ site: search.site }),
  loader: ({ deps }) => ({ brand: getSiteBrand(), ek: getIsEntreprenadkollLegalSite(deps.site) }),
  head: ({ loaderData }) => loaderData?.ek ? ekLegalHead("privacy") : brandHead(loaderData?.brand === "pizza", loaderData?.brand === "personalloggen", {
    meta: [
      { title: "GDPR & Integritetspolicy | Byggliggaren" },
      { name: "description", content: "Så hanterar Byggliggaren personuppgifter i enlighet med GDPR." },
      { property: "og:title", content: "GDPR och integritetspolicy | Byggliggaren" },
      { property: "og:description", content: "Läs hur Byggliggaren behandlar, skyddar och lagrar personuppgifter." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/gdpr" }],
  }),
  component: GdprPage,
});

function brandHead<T extends { meta: any[]; links?: any[] }>(pizza: boolean, loggen: boolean, h: T): T {
  if (!pizza && !loggen) return h;
  const swap = (v: unknown) => typeof v === "string"
    ? loggen
      ? v.replace(/byggliggaren\.com/g, "restaurangboken.se").replace(/Byggliggaren/g, "restaurangboken.se").replace(/projekt/g, "verksamhet")
      : v.replace(/byggliggaren\.com/g, "pizzaregistret.se").replace(/Byggliggaren/g, "Pizzaregistret").replace(/projekt/g, "verksamhet")
    : v;
  return { ...h, meta: h.meta.map((m) => ({ ...m, content: swap(m.content), title: swap(m.title) })).map((m) => Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined))), links: h.links?.map((l) => ({ ...l, href: swap(l.href) })) } as T;
}

function GdprPage() {
  const { brand, ek } = Route.useLoaderData();
  const pizza = brand === "pizza";
  const loggen = brand === "personalloggen";
  const app = useAppMode();
  if (ek) return <EkLegalPage kind="privacy" />;
  return (
    <div className={pizza ? "theme-pizza min-h-screen flex flex-col bg-background text-foreground" : loggen ? "theme-loggen min-h-screen flex flex-col bg-background text-foreground" : "min-h-screen flex flex-col bg-background"}>
      {/* Appskalet: egen vy med logga och kryss i stället för webbens meny (styrs av CSS). */}
      <AppLegalBar />
      <div className="legal-web-header">{loggen ? <LoggenHeader /> : pizza ? <PizzaHeader /> : <MarketingHeader />}</div>
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12 prose prose-sm">
        <BrandedLegal pizza={pizza} loggen={loggen}>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Integritetspolicy (GDPR)</h1>
        <p className="mt-4 text-muted-foreground">
          Byggliggaren tillhandahålls av Valverick AB (org.nr 559573-1869). Vi behandlar personuppgifter i enlighet med
          dataskyddsförordningen (GDPR).
        </p>
        <h2 className="mt-8 text-xl font-semibold">Personuppgiftsansvarig</h2>
        <p className="mt-2 text-muted-foreground">
          Valverick AB är personuppgiftsansvarig för de uppgifter som behandlas i samband med ditt konto. Vid varje
          byggprojekt är beställaren av personalliggaren personuppgiftsansvarig för registrerade in- och utcheckningar;
          Byggliggaren är personuppgiftsbiträde. Personuppgiftsbiträdesavtalet ingår i{" "}
          <Link to="/terms" hash="personuppgiftsbitradesavtal" className="underline underline-offset-2">användarvillkoren</Link>.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Vilka uppgifter behandlas</h2>
        <p className="mt-2 text-muted-foreground">
          Kontouppgifter (namn, e-post), företagsuppgifter, samt incheckningsdata (namn, personnummer eller ID06-nummer,
          tidpunkt, projekt). Uppgifterna sparas så länge det krävs av Skatteverket (minst 2 år).
        </p>
        <p className="mt-2 text-muted-foreground">
          Väljer du på incheckningssidan att få en påminnelse om utcheckning sparas mobilens notisadress
          tillsammans med projektet och ditt namn i personallistan. Den används bara för påminnelsen och
          tas bort när du stänger av den eller när telefonen avslutar prenumerationen.
        </p>
        <p className="mt-2 text-muted-foreground">
          Skickar vi ett mejl till ett företag och mottagaren klickar på länken i mejlet kopplas besöket
          på webbplatsen (besökta sidor, tid och klick) till det företaget, så att vi kan följa upp
          intresset. Behandlingen grundas på berättigat intresse, och den som svarar nej tack får inga
          fler mejl.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Varför uppgifterna behandlas</h2>
        <p className="mt-2 text-muted-foreground">
          Uppgifterna behövs för att skapa och administrera konton och projekt, föra den elektroniska
          personalliggaren, visa aktuell närvaro, skapa exporter och ge support. Behandlingen grundas
          på avtal när den behövs för att leverera tjänsten, på rättslig förpliktelse när uppgifter
          måste sparas enligt lag och på berättigat intresse för säkerhet, felsökning och förebyggande
          av missbruk.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Lagring och gallring</h2>
        <p className="mt-2 text-muted-foreground">
          Uppgifter i personalliggaren sparas under den tid som krävs enligt tillämpliga regler och
          normalt minst två år efter utgången av det kalenderår då verksamheten avslutades. Konto- och
          betalningsunderlag sparas så länge de behövs för avtalet, bokföringen eller rättsliga krav.
          Filer och uppgifter i tillägg raderas automatiskt 30 dagar efter att projektet eller tillägget har
          avslutats. Ett avslutat projekt raderas automatiskt, med alla stämplingar och personuppgifter, när tre
          hela kalenderår har gått efter det år då projektet senast användes. Den ansvariga kunden kan ta bort
          ett avslutat projekt tidigare.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Delning och personuppgiftsbiträden</h2>
        <p className="mt-2 text-muted-foreground">
          Vi delar bara uppgifter med leverantörer som behövs för drift, lagring, betalning,
          e-postutskick och support. Dessa leverantörer behandlar uppgifter enligt avtal och får inte
          använda dem för egna ändamål. Uppgifter kan också lämnas till en myndighet när lagen kräver
          det eller när projektansvarig uttryckligen delar en kontrollvy eller export.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Säkerhet</h2>
        <p className="mt-2 text-muted-foreground">
          Åtkomst begränsas till behöriga användare och uppgifter överförs via krypterade anslutningar.
          Vi använder tekniska och organisatoriska skydd för att motverka obehörig åtkomst, ändring,
          förlust och spridning. Säkerhetskopiering, behörighetskontroller och löpande uppföljning är
          delar av skyddet. Kunden ansvarar samtidigt för säkra inloggningsuppgifter och för att endast
          rätt personer får tillgång till projektet.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Cookies och lokal lagring</h2>
        <p className="mt-2 text-muted-foreground">
          Nödvändig lokal lagring används för inloggning, säkerhet och val som krävs för att tjänsten
          ska fungera. Informationen används för att förstå hur tjänsten fungerar och förbättra den,
          inte för att sälja personuppgifter.
        </p>
        <p className="mt-2 text-muted-foreground">
          Med ditt samtycke använder vi Google Analytics och Google Ads (mottagare: Google) för
          besöksstatistik och för att mäta vilka annonser som leder till registreringar. Uppgifter
          som skickas är bl.a. besökta sidor, enhets- och webbläsarinformation, ungefärlig plats
          och cookie-ID. Besökare i EES, Storbritannien och Schweiz får frågan innan något sätts.
          Ditt val sparas med datum i din webbläsare, och du kan när som helst ändra eller ta
          tillbaka det via "Cookie-inställningar" i sidfoten. Läs mer om hur Google använder
          uppgifterna på{" "}
          <a href="https://business.safety.google/privacy/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            business.safety.google/privacy
          </a>
          .
        </p>
        <p className="mt-2 text-muted-foreground">
          För vår egen besöksstatistik sparas ett slumpat besöks-ID i webbläsarens lokala lagring. Det
          används för att räkna besök, besökta sidor, tid på sidan och klick.
        </p>
        <p className="mt-2 text-muted-foreground">
          Webbplatsen använder dessutom Lovables besöksstatistik. Den använder inga cookies, sparar
          ingenting på din enhet, behåller inga IP-adresser och identifierar inte besökare. Den
          registrerar besökta sidor, varifrån besökare kommer, land, webbläsare, operativsystem och
          enhetstyp, hur länge besöket varar, hur snabbt sidorna laddas, fel samt klick. Detaljerade
          uppgifter sparas i 90 dagar och dagliga sammanställningar i ett år. Lovable samlar in
          uppgifterna åt oss.{" "}
          <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            Lovables integritetspolicy
          </a>{" "}
          förklarar hur de hanteras.
        </p>
        <p className="mt-2 text-muted-foreground">
          Där vi frågar först registreras klick först efter att du har godkänt. På andra håll
          registreras de tills du säger nej. Skickar din webbläsare en Global Privacy Control-signal
          registreras de aldrig. Grundläggande besöksstatistik räknas för alla besökare, oavsett vad du
          väljer i cookie-rutan: besökta sidor, tid på sidan, sidhastighet och fel. Det sker utan
          cookies och identifierar dig inte.
        </p>
        <p className="mt-2 text-muted-foreground">
          Vår driftleverantör sätter en strikt nödvändig cookie. Den ser till att varje sida du laddar
          kommer från samma version av webbplatsen. Den innehåller ingen information om dig och upphör
          inom 7 dagar.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Dina rättigheter</h2>
        <p className="mt-2 text-muted-foreground">
          Du har rätt till registerutdrag, rättelse, radering och dataportabilitet. Kontakta oss på
          info@byggliggaren.com.
        </p>
        <p className="mt-2 text-muted-foreground">
          Du kan även invända mot viss behandling eller begära att den begränsas. Om du anser att
          personuppgifter hanteras felaktigt har du rätt att lämna klagomål till
          Integritetsskyddsmyndigheten. En begäran besvaras efter att vi har kunnat bekräfta din
          identitet och bedöma vilka lagkrav som gäller för uppgifterna. Kontakta oss via e-post om
          du vill använda någon av dina rättigheter eller har frågor om vår personuppgiftshantering.
        </p>
        </BrandedLegal>
      </main>
      {/* Appskalet: ingen marknadssidfot under villkor och integritet. */}
      {!app.native && (loggen ? <LoggenFooter /> : pizza ? <PizzaFooter /> : <MarketingFooter />)}
    </div>
  );
}
