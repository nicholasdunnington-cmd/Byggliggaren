import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { PizzaHeader, PizzaFooter } from "@/components/pizza/PizzaLanding";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLanding";
import { BrandedLegal } from "@/components/pizza/BrandedLegal";
import { getSiteBrand } from "@/lib/site-brand";
import { useAppMode } from "@/lib/app-mode";
import { AppLegalBar } from "@/components/AppLegalBar";
import { TERMS_VERSION, TERMS_UPDATED_AT, formatTermsDate } from "@/lib/terms";
import { EkLegalPage, ekLegalHead } from "@/components/entreprenadkoll/EkLegalPage";
import { getIsEntreprenadkollLegalSite } from "@/lib/entreprenadkoll-site";

export const Route = createFileRoute("/terms")({
  validateSearch: (search: Record<string, unknown>): { site?: string } => typeof search["site"] === "string" ? { site: search["site"] } : {},
  loaderDeps: ({ search }) => ({ site: search.site }),
  loader: ({ deps }) => ({ brand: getSiteBrand(), ek: getIsEntreprenadkollLegalSite(deps.site) }),
  head: ({ loaderData }) => loaderData?.ek ? ekLegalHead("terms") : brandHead(loaderData?.brand === "pizza", loaderData?.brand === "personalloggen", {
    meta: [
      { title: "Användarvillkor | Byggliggaren" },
      { name: "description", content: "Villkor för att använda Byggliggaren." },
      { property: "og:title", content: "Användarvillkor | Byggliggaren" },
      { property: "og:description", content: "Läs villkoren för konto, projekt, betalning och användning av Byggliggaren." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/terms" }],
  }),
  component: TermsPage,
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

function TermsPage() {
  const { brand, ek } = Route.useLoaderData();
  const pizza = brand === "pizza";
  const loggen = brand === "personalloggen";
  const construction = !pizza && !loggen;
  const app = useAppMode();
  if (ek) return <EkLegalPage kind="terms" />;
  return (
    <div className={pizza ? "theme-pizza min-h-screen flex flex-col bg-background text-foreground" : loggen ? "theme-loggen min-h-screen flex flex-col bg-background text-foreground" : "min-h-screen flex flex-col bg-background"}>
      {/* Appskalet: egen vy med logga och kryss i stället för webbens meny (styrs av CSS). */}
      <AppLegalBar />
      <div className="legal-web-header">{loggen ? <LoggenHeader /> : pizza ? <PizzaHeader /> : <MarketingHeader />}</div>
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12">
        <BrandedLegal pizza={pizza} loggen={loggen}>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Användarvillkor</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Version {loggen ? "2027-01-01" : construction ? "2026-12-31" : TERMS_VERSION} · Senast uppdaterad {formatTermsDate(loggen ? "2027-01-01" : construction ? "2026-12-31" : TERMS_UPDATED_AT)}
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

        <h2 className="mt-8 text-xl font-semibold">Vårt ansvar</h2>
        <p className="mt-2 text-muted-foreground">Valverick AB ansvarar för att:</p>
        <ul className="mt-2 list-disc pl-6 text-muted-foreground space-y-1">
          <li>tjänstens funktioner för in- och utcheckning är utformade för att möta Skatteverkets krav på elektronisk personalliggare,</li>
          <li>registrerade uppgifter lagras säkert, med tidsstämpel och utan att ursprungliga registreringar skrivs över; rättelser sparas spårbart,</li>
          <li>uppgifterna kan visas och exporteras vid Skatteverkets kontrollbesök och sparas under den tid som lagen kräver,</li>
          <li>vidta rimliga tekniska och organisatoriska åtgärder för att skydda uppgifterna mot obehörig åtkomst och förlust, inklusive regelbunden säkerhetskopiering,</li>
          <li>åtgärda fel i tjänsten skyndsamt när de upptäcks eller rapporteras till oss,</li>
          <li>i rimlig tid informera kunden om större förändringar eller störningar som påverkar tjänsten.</li>
        </ul>
        <p className="mt-2 text-muted-foreground">
          Om ett fel i tjänsten beror på oss åtgärdar vi det utan kostnad. Kunden ansvarar för att arbetet på arbetsplatsen sköts enligt lag, till exempel att alla som arbetar faktiskt checkar in.
        </p>

        {construction ? (
          <>
            <h2 className="mt-8 text-xl font-semibold">Arbetsmiljö, skyddsrond och Entreprenaddagbok</h2>
            <p className="mt-2 text-muted-foreground">
              Tilläggets funktioner för arbetsmiljöplan, dokument, entreprenaddagbok och digital skyddsrond är administrativa och tekniska hjälpmedel för kundens egen dokumentation och informationsspridning. Mallar, checklistor, påminnelser och exempeltexter från Byggliggaren är vägledning och utgör varken juridisk, teknisk eller arbetsmiljömässig rådgivning eller besiktning.
            </p>
            <p className="mt-2 text-muted-foreground">
              Ansvaret för arbetsmiljön ligger alltid hos kunden och de roller som lagen anger, till exempel byggherre, BAS-P, BAS-U och berörda arbetsgivare. Det gäller det systematiska arbetsmiljöarbetet, riskbedömningar, åtgärder och uppföljning samt att arbetsmiljöplanen finns, är korrekt och anpassad till projektet, hålls uppdaterad och att alla får den information de behöver. Kunden ansvarar också för att uppgifterna i checklistor, protokoll och dagbok är riktiga och fullständiga.
            </p>
            <p className="mt-2 text-muted-foreground">
              Att en checklista fylls i, att en plan godkänns eller att ett skyddsrondsprotokoll skapas i Byggliggaren visar vad kunden själv har registrerat. Det innebär ingen granskning från Valverick AB och ingen garanti för att arbetsplatsen uppfyller gällande regler eller är fri från risker och brister, och det ersätter inte genomgång, introduktion eller tillsyn på plats. Valverick AB utför ingen kontroll eller tillsyn på arbetsplatsen.
            </p>
            <p className="mt-2 text-muted-foreground">
              Valverick AB ansvarar inte för brister i arbetsmiljön, tillbud, olyckor, personskador eller sakskador på kundens arbetsplats, och inte heller för beslut, förelägganden, sanktionsavgifter eller viten från Arbetsmiljöverket eller andra myndigheter. Om någon utomstående, till exempel en arbetstagare, en underentreprenör eller en myndighet, riktar krav mot Valverick AB på grund av förhållanden på kundens arbetsplats ska kunden hålla Valverick AB skadeslöst.
            </p>
          </>
        ) : (
          <>
            <h2 className="mt-8 text-xl font-semibold">Arbetsmiljö &amp; Dokument</h2>
            <p className="mt-2 text-muted-foreground">
              Tillägget är ett verktyg för att samla dokument och för att dela arbetsmiljöplanen med dem som arbetar på arbetsplatsen samt spara vem som godkänt vilken version och när. Mallar, checklistor och texter från Byggliggaren är vägledning och ingen juridisk eller arbetsmiljömässig rådgivning.
            </p>
            <p className="mt-2 text-muted-foreground">
              Ansvaret för arbetsmiljön ligger alltid hos kunden och de roller som lagen anger, till exempel byggherre, BAS-P och BAS-U. Kunden ansvarar för att arbetsmiljöplanen finns, att innehållet är korrekt och anpassat till projektet, att den hålls uppdaterad, att riskerna åtgärdas och att alla får den information de behöver. Ett godkännande i Byggliggaren visar att personen har bekräftat planen, men ersätter inte genomgång, introduktion eller tillsyn på plats. Valverick AB ansvarar inte för olyckor, brister i arbetsmiljön eller beslut och sanktioner från Arbetsmiljöverket eller andra myndigheter.
            </p>
          </>
        )}

        <h2 className="mt-8 text-xl font-semibold">Ansvarsbegränsning</h2>
        <p className="mt-2 text-muted-foreground">
          Kunden ansvarar fullt ut för att personalliggaren används korrekt och att arbetsplatsen uppfyller krav från myndigheter, inklusive regler från Skatteverket och Arbetsmiljöverket.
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

        <h2 id="personuppgiftsbitradesavtal" className="mt-8 text-xl font-semibold scroll-mt-24">Personuppgifter och personuppgiftsbiträdesavtal</h2>
        <p className="mt-2 text-muted-foreground">
          Det här avsnittet är personuppgiftsbiträdesavtalet mellan kunden och Valverick AB enligt artikel 28 i dataskyddsförordningen (GDPR). Det gäller från det att kunden godkänner användarvillkoren och så länge Valverick AB behandlar personuppgifter för kundens räkning. Något separat undertecknande behövs inte.
        </p>
        <h3 className="mt-5 font-semibold">Roller</h3>
        <p className="mt-2 text-muted-foreground">
          Kunden är personuppgiftsansvarig för de uppgifter som kunden och personerna på arbetsplatsen registrerar i tjänsten. Valverick AB är personuppgiftsbiträde och behandlar uppgifterna för kundens räkning. För uppgifter om kundens eget konto och betalning är Valverick AB personuppgiftsansvarig, vilket beskrivs i integritetspolicyn.
        </p>
        <h3 className="mt-5 font-semibold">Vad som behandlas och varför</h3>
        <p className="mt-2 text-muted-foreground">
          Uppgifterna behandlas för att tillhandahålla tjänsten: föra personalliggaren, visa närvaro, skapa exporter och rapporter samt de tilläggsfunktioner kunden har valt. Behandlingen rör personer som arbetar på arbetsplatsen och kundens kontaktpersoner. Uppgifterna är namn, personnummer, samordningsnummer eller annat identitetsnummer, företagstillhörighet, tidpunkter för in- och utcheckning, kontaktuppgifter och övriga uppgifter som kunden själv väljer att registrera.
        </p>
        <h3 className="mt-5 font-semibold">Instruktioner och sekretess</h3>
        <p className="mt-2 text-muted-foreground">
          Valverick AB behandlar uppgifterna endast enligt kundens instruktioner. Instruktionerna utgörs av dessa villkor och av de val kunden gör i tjänsten. Om vi anser att en instruktion strider mot dataskyddsreglerna meddelar vi kunden. De personer hos oss som har åtkomst till uppgifterna omfattas av tystnadsplikt och har bara den åtkomst som arbetet kräver.
        </p>
        <h3 className="mt-5 font-semibold">Säkerhet</h3>
        <p className="mt-2 text-muted-foreground">
          Vi vidtar tekniska och organisatoriska åtgärder för att skydda uppgifterna. Dit hör krypterad överföring, behörighetsstyrning så att bara behöriga i respektive projekt kommer åt uppgifterna, daglig säkerhetskopiering av databasen och löpande uppföljning av fel och säkerhet. Databasen med personalliggarens uppgifter lagras inom EU.
        </p>
        <h3 className="mt-5 font-semibold">Underbiträden</h3>
        <p className="mt-2 text-muted-foreground">
          Kunden godkänner att Valverick AB anlitar underbiträden för drift och lagring, {construction || loggen ? "e-postutskick" : "e-post- och SMS-utskick"} samt betalning. Underbiträden binds av avtal med motsvarande skyldigheter som i detta avsnitt, och Valverick AB ansvarar för dem gentemot kunden. {construction || loggen ? <>Den aktuella förteckningen finns öppet nedan, med separat <Link to="/driftinformation" className="underline underline-offset-2">information om drift och lagring</Link>.</> : "En aktuell förteckning lämnas på begäran."} Innan ett nytt underbiträde börjar behandla kundens uppgifter informerar vi om det, och kunden kan då invända eller avsluta tjänsten.
        </p>
        {loggen && <section id="underbitraden" className="mt-5 space-y-4 scroll-mt-24">
          <h4 className="font-semibold">Förteckning för Restaurangboken · 1 januari 2027</h4>
          <p className="text-muted-foreground">Här anges underbiträden och andra tjänsteleverantörer. En leverantör kan vara självständigt personuppgiftsansvarig för vissa behandlingar; alla nedanstående tjänster är därför inte underbiträden för personalliggaren.</p>
          <dl className="space-y-4 text-sm">
            <div className="rounded-lg border border-border p-4"><dt className="font-semibold">Drift, konton, lagring och systemmejl</dt><dd className="mt-1 text-muted-foreground">Leverantör, databasregion och avtalsinformation finns öppet på <Link to="/driftinformation" className="underline underline-offset-2">Information om drift och lagring</Link>. Systemmejl omfattar bland annat inloggning, välkomstmejl, schemamejl och kvittolänkar.</dd></div>
            <div className="rounded-lg border border-border p-4"><dt className="font-semibold">Stripe</dt><dd className="mt-1 text-muted-foreground">Betalningar och abonnemang: kund-, fakturerings- och betalningsuppgifter, inte personalliggarens stämplingar. Stripe kan vara både biträde och självständigt ansvarig beroende på behandlingen. Överföringar utanför EU/EES beskrivs i <a href="https://stripe.com/legal/dpa" className="underline">Stripes biträdesavtal</a> och <a href="https://stripe.com/legal/dta" className="underline">överföringsvillkor</a>; tjänsten anges inte som enbart EU-lagring.</dd></div>
            <div className="rounded-lg border border-border p-4"><dt className="font-semibold">One.com</dt><dd className="mt-1 text-muted-foreground">Vår e-postlåda för support, företagsutskick och svar: adresser och mejlinnehåll. Inte lagring av personalliggaren. Exakt lagringsland för vår e-postlåda är inte verifierat. <a href="https://www.one.com/en-us/legal/dpa/" className="underline">Biträdesavtal</a> · <a href="https://www.one.com/en-us/legal/privacy/" className="underline">Integritetspolicy</a>.</dd></div>
          </dl>
          <h4 className="font-semibold">Tjänster som du själv väljer</h4>
          <p className="text-sm text-muted-foreground">Google och Apple används om du väljer deras inloggning och omfattas också av sina egna villkor och integritetspolicyer. Löneunderlaget laddas ner som en fil som öppnas i Excel; det skickas inte automatiskt till ett externt lönesystem. SMS-länkar öppnar din egen SMS-app och innebär inte att Restaurangboken anlitar en SMS-leverantör för utskicket.</p>
          <p className="text-sm text-muted-foreground">Kontakta info@restaurangboken.se för frågor om förteckningen eller invändningar mot ett nytt underbiträde. Mer om besöksstatistik, cookies och övrig behandling finns i <Link to="/gdpr" className="underline underline-offset-2">integritetspolicyn</Link>.</p>
        </section>}
        {construction && <section id="underbitraden" className="mt-5 space-y-4 scroll-mt-24">
          <h4 className="font-semibold">Förteckning för Byggliggaren · 31 december 2026</h4>
          <p className="text-muted-foreground">Här anges underbiträden och andra tjänsteleverantörer. En leverantör kan vara självständigt personuppgiftsansvarig för vissa behandlingar; alla nedanstående tjänster är därför inte underbiträden för personalliggaren.</p>
          <dl className="space-y-4 text-sm">
            <div className="rounded-lg border border-border p-4"><dt className="font-semibold">Drift, konton, lagring och systemmejl</dt><dd className="mt-1 text-muted-foreground">Leverantör, databasregion och avtalsinformation finns öppet på <Link to="/driftinformation" className="underline underline-offset-2">Information om drift och lagring</Link>.</dd></div>
            <div className="rounded-lg border border-border p-4"><dt className="font-semibold">Resend (Plus Five Five, Inc.)</dt><dd className="mt-1 text-muted-foreground">Kvittomejl med PDF-bilaga. Behandlar mottagaradress, mejlinnehåll, bilaga och leveransuppgifter. Resends dokumentation anger att kontodata, inklusive mejlmetadata, loggar och API-poster, lagras i USA oavsett sändningsregion. <a href="https://resend.com/docs/dashboard/domains/regions" className="underline">Regioninformation</a> · <a href="https://resend.com/static/documents/resend-dpa-signed.pdf" className="underline">Biträdesavtal</a> · <a href="https://resend.com/legal/subprocessors/" className="underline">Underbiträden</a>.</dd></div>
            <div className="rounded-lg border border-border p-4"><dt className="font-semibold">Stripe</dt><dd className="mt-1 text-muted-foreground">Betalningar och abonnemang: kund-, fakturerings- och betalningsuppgifter, inte personalliggarens stämplingar. Stripe kan vara både biträde och självständigt ansvarig beroende på behandlingen. Överföringar utanför EU/EES beskrivs i <a href="https://stripe.com/legal/dpa" className="underline">Stripes biträdesavtal</a> och <a href="https://stripe.com/legal/dta" className="underline">överföringsvillkor</a>; tjänsten anges inte som enbart EU-lagring.</dd></div>
            <div className="rounded-lg border border-border p-4"><dt className="font-semibold">One.com</dt><dd className="mt-1 text-muted-foreground">Vår e-postlåda för support, företagsutskick och svar: adresser och mejlinnehåll. Inte lagring av personalliggaren. Exakt lagringsland för vår e-postlåda är inte verifierat. <a href="https://www.one.com/en-us/legal/dpa/" className="underline">Biträdesavtal</a> · <a href="https://www.one.com/en-us/legal/privacy/" className="underline">Integritetspolicy</a>.</dd></div>
          </dl>
          <h4 className="font-semibold">Tjänster som du själv väljer</h4>
          <p className="text-sm text-muted-foreground">Fortnox och Bokio tar emot tids- och kundunderlag när du aktiverar kopplingen och gör en överföring. Google och Apple används om du väljer deras inloggning. Dessa tjänster omfattas också av sina egna villkor och integritetspolicyer. SMS-länkar öppnar din egen SMS-app; de innebär inte att Byggliggaren anlitar en SMS-leverantör för utskicket.</p>
          <p className="text-sm text-muted-foreground">Kontakta info@byggliggaren.com för frågor om förteckningen eller invändningar mot ett nytt underbiträde. Mer om besöksstatistik, cookies och övrig behandling finns i <Link to="/gdpr" className="underline underline-offset-2">integritetspolicyn</Link>.</p>
        </section>}
        <p className="mt-2 text-muted-foreground">
          Om uppgifter behandlas utanför EU/EES sker det endast med stöd av de skyddsåtgärder som GDPR kräver, till exempel EU-kommissionens standardavtalsklausuler.
        </p>
        <h3 className="mt-5 font-semibold">Hjälp till kunden</h3>
        <p className="mt-2 text-muted-foreground">
          Kunden kan själv visa, rätta och exportera uppgifter i tjänsten. Därutöver hjälper vi kunden i rimlig omfattning att besvara en begäran från en registrerad person och att uppfylla kundens skyldigheter kring säkerhet, konsekvensbedömning och kontakt med tillsynsmyndigheten.
        </p>
        <h3 className="mt-5 font-semibold">Personuppgiftsincidenter</h3>
        <p className="mt-2 text-muted-foreground">
          Om vi upptäcker en personuppgiftsincident som rör kundens uppgifter underrättar vi kunden utan onödigt dröjsmål. Underrättelsen beskriver vad som har hänt, vilka uppgifter som berörs och vilka åtgärder vi har vidtagit, så att kunden kan fullgöra sin anmälningsskyldighet.
        </p>
        <h3 className="mt-5 font-semibold">Insyn och granskning</h3>
        <p className="mt-2 text-muted-foreground">
          På begäran lämnar vi den information som behövs för att visa att skyldigheterna i detta avsnitt uppfylls. Kunden har rätt att granska behandlingen efter rimlig förvarning, under sekretess och på ett sätt som inte äventyrar andra kunders uppgifter. Kunden står för sina egna kostnader för granskningen.
        </p>
        <h3 className="mt-5 font-semibold">När tjänsten avslutas</h3>
        <p className="mt-2 text-muted-foreground">
          Kunden kan exportera sina uppgifter under avtalstiden. Efter avslut finns personalliggarens uppgifter kvar under den tid som lagen kräver att de sparas, så att de kan visas vid en kontroll. Ett avslutat projekt raderas automatiskt, med alla stämplingar och personuppgifter, när tre hela kalenderår har gått efter det år då projektet senast användes. Kunden kan själv ta bort ett avslutat projekt tidigare och ansvarar då för att lagens krav på lagringstid är uppfyllda. Filer och uppgifter i tillägg raderas 30 dagar efter att projektet eller tillägget har avslutats. Säkerhetskopior skrivs över löpande.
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

        <h2 className="mt-8 text-xl font-semibold">Support och tillgänglighet</h2>
        <p className="mt-2 text-muted-foreground">
          Support lämnas via e-post på svenska. Vi försöker åtgärda fel skyndsamt men lämnar ingen
          garanti om en viss svarstid eller oavbruten tillgänglighet. Planerat underhåll genomförs så
          att påverkan begränsas när det är möjligt.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Immateriella rättigheter</h2>
        <p className="mt-2 text-muted-foreground">
          Byggliggaren, dess utformning, programvara och material tillhör Valverick AB eller dess
          licensgivare. Kunden behåller rätten till de uppgifter som kunden och projektets användare
          registrerar. Kunden får använda tjänsten under avtalstiden men får inte kopiera, sälja eller
          försöka kringgå tjänstens tekniska skydd.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Force majeure</h2>
        <p className="mt-2 text-muted-foreground">
          En part ansvarar inte för försening eller utebliven prestation som orsakas av en händelse
          utanför partens rimliga kontroll, exempelvis myndighetsbeslut, omfattande nätavbrott,
          naturhändelse, konflikt eller störning hos en nödvändig extern leverantör.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Tillämplig lag och tvist</h2>
        <p className="mt-2 text-muted-foreground">
          Villkoren följer svensk lag. Parterna ska i första hand försöka lösa en tvist genom dialog.
          Om det inte lyckas avgörs tvisten av svensk allmän domstol.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Kontakt</h2>
        <p className="mt-2 text-muted-foreground">
          📧 info@byggliggaren.com
        </p>
        </BrandedLegal>
      </main>
      {/* Appskalet: ingen marknadssidfot under villkor och integritet. */}
      {!app.native && (loggen ? <LoggenFooter /> : pizza ? <PizzaFooter /> : <MarketingFooter />)}
    </div>
  );
}
