import { createFileRoute } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { TERMS_VERSION, TERMS_UPDATED_AT, formatTermsDate } from "@/lib/terms";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Användarvillkor | Byggliggaren" },
      { name: "description", content: "Villkor för att använda Byggliggaren." },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Användarvillkor</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Version {TERMS_VERSION} · Senast uppdaterad {formatTermsDate(TERMS_UPDATED_AT)}
        </p>
        <p className="mt-4 text-muted-foreground">
          Byggliggaren tillhandahålls av Valverick AB (org.nr 559573-1869). Genom att skapa konto eller använda tjänsten accepterar du dessa användarvillkor.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Tjänsten</h2>
        <p className="mt-2 text-muted-foreground">
          Byggliggaren är en webbaserad tjänst för digital personalliggare inom byggverksamhet enligt svenska regler och krav från Skatteverket.
        </p>
        <p className="mt-2 text-muted-foreground">
          Vi strävar efter hög tillgänglighet och säker drift men garanterar inte att tjänsten alltid är fri från avbrott, fel eller tekniska störningar. Tillfälliga driftstopp kan förekomma vid underhåll, uppdateringar eller omständigheter utanför vår kontroll.
        </p>
        <p className="mt-2 text-muted-foreground">
          Vi förbehåller oss rätten att uppdatera, ändra eller vidareutveckla tjänsten.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Konto och användning</h2>
        <p className="mt-2 text-muted-foreground">Kunden ansvarar för att:</p>
        <ul className="mt-2 list-disc pl-6 text-muted-foreground space-y-1">
          <li>uppgifterna som registreras i tjänsten är korrekta och aktuella,</li>
          <li>inloggningsuppgifter hanteras säkert,</li>
          <li>endast behöriga personer använder tjänsten,</li>
          <li>personalliggaren används i enlighet med gällande lagstiftning.</li>
        </ul>
        <p className="mt-2 text-muted-foreground">
          Kontot får inte användas för olaglig verksamhet eller på ett sätt som kan skada tjänsten eller andra användare.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Pris och betalning</h2>
        <p className="mt-2 text-muted-foreground">
          Tjänsten kostar 299 kr per månad och aktivt projekt, exklusive moms.
        </p>
        <p className="mt-2 text-muted-foreground">
          Debitering sker löpande månadsvis. Projekt kan pausas eller avslutas när som helst utan bindningstid. Påbörjad abonnemangsperiod återbetalas normalt inte.
        </p>
        <p className="mt-2 text-muted-foreground">
          Vi förbehåller oss rätten att ändra priser. Prisändringar meddelas i förväg.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Ansvarsbegränsning</h2>
        <p className="mt-2 text-muted-foreground">
          Kunden ansvarar fullt ut för att personalliggaren används korrekt och att arbetsplatsen uppfyller krav från myndigheter, inklusive regler från Skatteverket.
        </p>
        <p className="mt-2 text-muted-foreground">Valverick AB ansvarar inte för:</p>
        <ul className="mt-2 list-disc pl-6 text-muted-foreground space-y-1">
          <li>felaktigt registrerade uppgifter,</li>
          <li>utebliven rapportering,</li>
          <li>skattetillägg, avgifter eller andra myndighetssanktioner,</li>
          <li>indirekta skador, utebliven vinst eller förlorad data,</li>
          <li>avbrott eller störningar som ligger utanför vår rimliga kontroll.</li>
        </ul>
        <p className="mt-2 text-muted-foreground">
          Valverick AB:s maximala ansvar är begränsat till det belopp kunden betalat för tjänsten under de senaste 12 månaderna.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Telefonbok på projekt</h2>
        <p className="mt-2 text-muted-foreground">
          Kunden kan välja att aktivera en telefonbok för ett projekt. När telefonboken är aktiverad godkänner den som registrerar sig på projektet att namn, uppgift/roll och mobilnummer visas för övriga personer som är registrerade på samma projekt. Uppgifterna delas inte utanför projektet. Kunden ansvarar för att informera personalen och kan stänga av telefonboken när som helst.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Personuppgifter</h2>
        <p className="mt-2 text-muted-foreground">
          Kunden ansvarar för att behandling av personuppgifter sker i enlighet med gällande dataskyddslagstiftning.
        </p>
        <p className="mt-2 text-muted-foreground">
          Valverick AB behandlar personuppgifter endast i den omfattning som krävs för att tillhandahålla tjänsten.
        </p>


        <h2 className="mt-8 text-xl font-semibold">Uppsägning och avstängning</h2>
        <p className="mt-2 text-muted-foreground">
          Kunden kan när som helst avsluta tjänsten.
        </p>
        <p className="mt-2 text-muted-foreground">
          Vi förbehåller oss rätten att stänga av konton vid misstänkt missbruk, obetalda fakturor eller användning som strider mot dessa villkor.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Ändringar av villkor</h2>
        <p className="mt-2 text-muted-foreground">
          Vi kan uppdatera dessa användarvillkor. Den senaste versionen finns alltid tillgänglig i tjänsten eller på webbplatsen.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Kontakt</h2>
        <p className="mt-2 text-muted-foreground">
          📧 info@byggliggaren.com
        </p>
      </main>
      <MarketingFooter />
    </div>
  );
}
