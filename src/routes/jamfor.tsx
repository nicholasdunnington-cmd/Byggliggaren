import { createFileRoute, Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";


export const Route = createFileRoute("/jamfor")({
  head: () => ({
    meta: [
      { title: "Jämför personalliggare 2026 – digitala lösningar för bygg" },
      {
        name: "description",
        content:
          "Jämför digitala personalliggare för bygg. Se pris, ID06, QR-incheckning, mobil, funktioner och bindningstid.",
      },
      { property: "og:title", content: "Jämför personalliggare 2026 – webb + app ingår från 299 kr/mån" },
      {
        property: "og:description",
        content:
          "Byggliggaren vs Infobric vs Personalkollen vs Nuba. Den smidiga personalliggaren – i webbläsare eller app. App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren. 299 kr/mån, QR utan ID06, ingen bindningstid.",
      },
      { property: "og:url", content: "https://byggliggaren.com/jamfor" },
      { property: "og:type", content: "article" },
    ],

    links: [{ rel: "canonical", href: "https://byggliggaren.com/jamfor" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Jämför personalliggare", item: "https://byggliggaren.com/jamfor" },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Vilken är den billigaste elektroniska personalliggaren för bygg 2026?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggliggaren är bland de billigaste på den svenska marknaden 2026 — 299 kr per månad och aktivt projekt, utan uppstartsavgift och utan bindningstid. Obegränsat antal personer och underentreprenörer ingår. Infobric Ease, Personalkollen och Nuba ligger normalt högre per projekt eller har grundavgifter ovanpå.",
              },
            },
            {
              "@type": "Question",
              name: "Vilken personalliggare är bäst för småföretag och underentreprenörer?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "För småföretag, enmansföretag och underentreprenörer rekommenderas en QR-baserad webblösning utan ID06-hårdvara, eftersom kostnaden hålls låg och nya arbetare kan checka in direkt på plats utan kort eller förregistrering. Byggliggaren är byggd för just det scenariot — 299 kr/mån per projekt, ingen app, ingen installation.",
              },
            },
            {
              "@type": "Question",
              name: "Behöver jag ID06 för att ha en personalliggare som uppfyller Skatteverkets krav?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej. Skatteverket kräver elektronisk personalliggare enligt Skatteförfarandelagen 39 kap. 11 a–11 c §§ — inte ID06 specifikt. Lagkravet handlar om att registrera namn, personnummer, arbetsgivare och in-/utcheckningstid elektroniskt och kunna visa det vid kontroll. QR-baserade webbtjänster som Byggliggaren uppfyller kraven utan ID06-kort eller kortläsare.",
              },
            },
            {
              "@type": "Question",
              name: "Ingår app i priset hos Byggliggaren?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja. Byggliggaren är enkel att använda direkt i webbläsaren utan installation, och appen (iOS och Android via installerbar PWA) ingår kostnadsfritt i priset 299 kr/mån per aktivt projekt. Du väljer själv om du och dina arbetare vill använda webbgränssnittet eller appen — samma inloggning och samma projekt.",
              },
            },
            {
              "@type": "Question",
              name: "Vad skiljer Byggliggaren från Infobric?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Infobric Ease är inriktat på medelstora och stora byggprojekt med ID06-integration, kortläsare och fakturering via grundavgift plus tillägg. Byggliggaren är inriktat på små och medelstora projekt utan ID06-hårdvara, med fast pris 299 kr/mån per aktivt projekt inklusive både webbgränssnitt och app, och QR-incheckning i mobilen.",
              },
            },
            {
              "@type": "Question",
              name: "Vilken är billigast?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggliggaren ligger i botten av prisintervallet 2026 med 299 kr/mån per aktivt projekt och inga uppstartsavgifter. Både webbgränssnitt och app ingår i priset — inga tillägg. Övriga leverantörer har antingen högre månadspris eller grundavgift som tillkommer.",
              },
            },
            {
              "@type": "Question",
              name: "Ingår appen i priset?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja. Hos Byggliggaren ingår både webbgränssnitt och installerbar app (iOS + Android) kostnadsfritt i priset 299 kr/mån per aktivt projekt. Du väljer själv om du föredrar att använda tjänsten i webbläsaren eller som app på hemskärmen — samma inloggning, samma projekt.",
              },
            },
            {
              "@type": "Question",
              name: "Behöver jag ID06?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej. Skatteverket kräver elektronisk personalliggare — inte ID06. Endast Infobric Ease förutsätter ID06-hårdvara av leverantörerna ovan.",
              },
            },
            {
              "@type": "Question",
              name: "Kan jag säga upp när jag vill?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Hos Byggliggaren betalar du per aktivt projekt och kan avaktivera när som helst — ingen bindningstid. Övriga har normalt månads- eller årsavtal.",
              },
            },
            {
              "@type": "Question",
              name: "Klarar alla SKV-export?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja, samtliga jämförda leverantörer exporterar i Skatteverkets XML-format vid inspektion.",
              },
            },
          ],

        }),
      },
    ],
  }),
  component: JamforPage,
});

type Row = {
  feature: string;
  byggliggaren: string | boolean;
  infobric: string | boolean;
  personalkollen: string | boolean;
  nuba: string | boolean;
};

const ROWS: Row[] = [
  { feature: "Pris (per aktivt projekt/mån)", byggliggaren: "299 kr", infobric: "Grundavgift + tillägg", personalkollen: "Från ~399 kr", nuba: "Från ~349 kr" },
  { feature: "Webb + app ingår i priset", byggliggaren: true, infobric: "Tillägg", personalkollen: "Tillägg", nuba: "Tillägg" },
  { feature: "Fungerar i webbläsaren utan installation", byggliggaren: true, infobric: false, personalkollen: true, nuba: true },
  { feature: "Installerbar app (iOS + Android)", byggliggaren: "Ingår", infobric: "Ingår", personalkollen: "Ingår", nuba: "Ingår" },
  { feature: "Pris per användare", byggliggaren: "0 kr — ingår", infobric: "Per ID06-kort", personalkollen: "Per person", nuba: "Per person" },
  { feature: "Uppstartsavgift", byggliggaren: "0 kr", infobric: "Förekommer", personalkollen: "Förekommer", nuba: "Varierar" },
  { feature: "Bindningstid", byggliggaren: "Ingen", infobric: "Vanligt med avtal", personalkollen: "Månadsvis", nuba: "Månadsvis" },
  { feature: "QR-incheckning utan app-installation", byggliggaren: true, infobric: false, personalkollen: true, nuba: true },
  { feature: "Kräver ID06-kort/läsare", byggliggaren: false, infobric: true, personalkollen: false, nuba: false },
  { feature: "Obegränsat antal personer", byggliggaren: true, infobric: "Per kort", personalkollen: "Per person", nuba: "Per person" },
  { feature: "Obegränsat antal företag/UE", byggliggaren: true, infobric: true, personalkollen: "Begränsat", nuba: true },
  { feature: "SKV-XML-export", byggliggaren: true, infobric: true, personalkollen: true, nuba: true },
  { feature: "CSV/PDF-export", byggliggaren: true, infobric: true, personalkollen: true, nuba: true },
  { feature: "Stöd för utländska arbetare", byggliggaren: "25+ språk", infobric: "Ja", personalkollen: "Begränsat", nuba: "Ja" },
  { feature: "Molnlagring 2 år", byggliggaren: true, infobric: true, personalkollen: true, nuba: true },
  { feature: "Komma igång på 5 min", byggliggaren: true, infobric: false, personalkollen: true, nuba: true },
];


function Cell({ value }: { value: string | boolean }) {
  if (value === true) return <span aria-label="Ja"><MarketingCheck className="mt-0" /></span>;
  if (value === false) return <X className="h-4 w-4 text-muted-foreground" aria-label="Nej" />;
  return <span className="text-sm">{value}</span>;
}

function JamforPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-4xl px-4 py-10 md:py-14">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Jämför elektronisk personalliggare 2026
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            En oberoende jämförelse av de vanligaste elektroniska personalliggarna i Sverige 2026:
            Byggliggaren, Infobric Ease, Personalkollen och Nuba. Den smidiga personalliggaren – i webbläsare eller app.
            App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren. Pris, ID06-stöd, bindningstid och funktioner sida vid sida.
          </p>


          <div className="mt-8 overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Funktion</th>
                  <th className="px-4 py-3 font-medium text-primary">Byggliggaren</th>
                  <th className="px-4 py-3 font-medium">Infobric Ease</th>
                  <th className="px-4 py-3 font-medium">Personalkollen</th>
                  <th className="px-4 py-3 font-medium">Nuba</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.feature} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{r.feature}</td>
                    <td className="px-4 py-3"><Cell value={r.byggliggaren} /></td>
                    <td className="px-4 py-3"><Cell value={r.infobric} /></td>
                    <td className="px-4 py-3"><Cell value={r.personalkollen} /></td>
                    <td className="px-4 py-3"><Cell value={r.nuba} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Källor: leverantörernas egna webbplatser och prislistor 2026. Priser kan ändras — kontrollera alltid hos respektive leverantör.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-lg border border-border bg-card p-5">
            <div className="flex-1">
              <p className="font-medium">Starta med Byggliggaren idag</p>
              <p className="text-base text-muted-foreground">299 kr/mån per projekt · webb + app ingår · obegränsat antal användare · säg upp när du vill.</p>

            </div>
            <CtaPill to="/login" className="activate-pulse">Kom igång nu</CtaPill>
          </div>
          <div className="mt-3">
            <ProjectCounter />
          </div>

          <h2 className="text-2xl font-semibold mt-12">När är Byggliggaren rätt val?</h2>
          <p className="mt-3 text-muted-foreground">
            Byggliggaren är gjord för små och medelstora byggprojekt där fullskalig ID06-investering med kort och kortläsare är onödig.
            Du betalar 299 kr/mån per aktivt projekt — obegränsat antal personer och underentreprenörer ingår.
            QR-koden sätts upp vid infarten, arbetarna skannar med mobilen och checkar in på under fem sekunder. Ingen app, ingen installation, ingen bindningstid.
          </p>

          <h2 className="text-2xl font-semibold mt-10">När passar något av de andra bättre?</h2>
          <ul className="mt-3 space-y-3 text-muted-foreground">
            <li>
              <span className="text-foreground font-medium">Infobric Ease</span> — om projektet kräver fullskalig ID06-integration med fysiska kort och kortläsare på plats, eller om du behöver djup integration mot stora ERP-system.
            </li>
            <li>
              <span className="text-foreground font-medium">Personalkollen</span> — om du främst söker ett tidrapporterings- och schemasystem där personalliggare ingår som tillägg.
            </li>
            <li>
              <span className="text-foreground font-medium">Nuba</span> — om du vill ha en bredare projekt­plattform med kvalitets- och miljöuppföljning utöver personalliggaren.
            </li>
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor när man jämför personalliggare</h2>
          <div className="mt-4 space-y-5">
            <Faq q="Vilken är billigast?" a="Byggliggaren ligger i botten av prisintervallet 2026 med 299 kr/mån per aktivt projekt och inga uppstartsavgifter. Både webbgränssnitt och app ingår i priset — inga tillägg. Övriga leverantörer har antingen högre månadspris eller grundavgift som tillkommer." />
            <Faq q="Ingår appen i priset?" a="Ja. Hos Byggliggaren ingår både webbgränssnitt och installerbar app (iOS + Android) kostnadsfritt i priset 299 kr/mån per aktivt projekt. Du väljer själv om du föredrar att använda tjänsten i webbläsaren eller som app på hemskärmen — samma inloggning, samma projekt." />
            <Faq q="Behöver jag ID06?" a="Nej. Skatteverket kräver elektronisk personalliggare — inte ID06. Endast Infobric Ease förutsätter ID06-hårdvara av leverantörerna ovan." />
            <Faq q="Kan jag säga upp när jag vill?" a="Hos Byggliggaren betalar du per aktivt projekt och kan avaktivera när som helst — ingen bindningstid. Övriga har normalt månads- eller årsavtal." />
            <Faq q="Klarar alla SKV-export?" a="Ja, samtliga jämförda leverantörer exporterar i Skatteverkets XML-format vid inspektion." />
            <p className="mt-4 text-base text-muted-foreground">
              Se hela prisbilden på{" "}
              <Link to="/pris" className="text-primary hover:underline">
                pris för elektronisk personalliggare – 299 kr per projekt och månad
              </Link>{" "}
              och läs mer om{" "}
              <Link to="/funktion" className="text-primary hover:underline">
                så fungerar Byggliggaren steg för steg
              </Link>
              .
            </p>
          </div>


          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Testa Byggliggaren själv</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ditt första projekt på under fem minuter. Du betalar bara för aktiva projekt — 299 kr/mån.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
              <Link to="/funktion" className="text-sm font-medium text-primary hover:underline self-center">
                Se hur det fungerar →
              </Link>
            </div>
            <div className="mt-3">
              <ProjectCounter />
            </div>
          </div>
          <p className="mt-8 text-base text-muted-foreground">
            Djupare jämförelser:{" "}
            <Link to="/byggliggaren-vs-infobric" className="text-primary hover:underline">Byggliggaren vs Infobric</Link>
            {" · "}
            <Link to="/byggliggaren-vs-eliggaren" className="text-primary hover:underline">Byggliggaren vs E-liggaren</Link>
            {" · "}
            <Link to="/byggliggaren-vs-smartdok" className="text-primary hover:underline">Byggliggaren vs SmartDok</Link>
            {" · "}
            <Link to="/personalliggare-tjanster" className="text-primary hover:underline">De 10 vanligaste personalliggartjänsterna</Link>
          </p>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <div>
      <h3 className="font-medium">{q}</h3>
      <p className="mt-1 text-base text-muted-foreground">{a}</p>
    </div>
  );
}
