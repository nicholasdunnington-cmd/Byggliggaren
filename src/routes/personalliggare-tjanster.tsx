import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { VsCta, VsFaq } from "@/components/VsComparison";

const TITLE = "Typer av personalliggare 2026 – så väljer du rätt";
const DESC =
  "Guide till olika typer av elektronisk personalliggare 2026: QR-baserade, kortbaserade och moduler i större system. Frågor att ställa om pris, ID06, app och SKV-export.";
const URL = "https://byggliggaren.com/personalliggare-tjanster";

type Service = {
  name: string;
  focus: string;
  pricing: string;
  fit: string;
};

const SERVICES: Service[] = [
  {
    name: "Byggliggaren",
    focus: "Elektronisk personalliggare med QR-incheckning i mobilen, webb + app i samma pris.",
    pricing: "299 kr/mån per aktivt projekt, exkl. moms. Ingen uppstartsavgift, ingen bindningstid.",
    fit: "Små och medelstora entreprenader, ROT, mark och underentreprenörer som vill vara igång på fem minuter.",
  },
  {
    name: "QR- och mobilbaserade personalliggare",
    focus: "Incheckning med egen mobil via QR-kod eller länk, utan kort eller kortläsare.",
    pricing: "Ofta abonnemang per projekt eller per person – jämför hur kostnaden påverkas när arbetslaget växer.",
    fit: "Små och medelstora projekt med många underentreprenörer och kortvariga besök.",
  },
  {
    name: "Kort- och ID06-baserade lösningar",
    focus: "Incheckning med passerkort i kortläsare vid entré eller grind.",
    pricing: "Abonnemang, ibland kompletterat med hårdvara – fråga leverantören om helhetskostnaden.",
    fit: "Projekt där byggherren kräver kortläsare eller passerkontroll.",
  },
  {
    name: "Fältplattformar med flera moduler",
    focus: "Personalliggare tillsammans med tid, dokumentation, HMS eller egenkontroller.",
    pricing: "Varierar mellan leverantörer, ofta licens per användare.",
    fit: "Företag som vill samla flera arbetsflöden i ett system.",
  },
  {
    name: "Schema- och tidrapportsystem",
    focus: "Schemaläggning och tidrapportering där personalliggare ingår som en del.",
    pricing: "Varierar mellan leverantörer.",
    fit: "Verksamheter som främst behöver schema och tid.",
  },
  {
    name: "Projekt- och ekonomiverktyg för hantverkare",
    focus: "Offert, order och tid där personalliggare kan ingå.",
    pricing: "Varierar mellan leverantörer.",
    fit: "Hantverksföretag som vill ha administrationen i ett verktyg.",
  },
  {
    name: "Modul i affärs- eller lönesystem",
    focus: "Personalliggare som tillägg i ett befintligt system.",
    pricing: "Tillägg till befintlig licens.",
    fit: "Företag som redan har ett affärssystem och vill hålla allt på ett ställe.",
  },
];

export const Route = createFileRoute("/personalliggare-tjanster")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: "Typer av personalliggare 2026" },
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
          "@type": "ItemList",
          name: "Typer av personalliggare 2026",
          itemListElement: SERVICES.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: s.name,
            description: s.focus,
          })),
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Jämför personalliggare", item: "https://byggliggaren.com/jamfor" },
            { "@type": "ListItem", position: 2, name: "Typer av personalliggare", item: URL },
          ],
        }),
      },
    ],
  }),
  component: PersonalliggareTjansterPage,
});

function PersonalliggareTjansterPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-4xl px-4 py-10 md:py-14">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Typer av personalliggare 2026
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggarens guide till olika typer av elektronisk personalliggare — vad de fokuserar på och
            vem de kan passa. Beskrivningarna är generella; kontrollera alltid aktuella priser och
            villkor direkt hos respektive leverantör.
          </p>

          <div className="mt-8 space-y-4">
            {SERVICES.map((s, i) => (
              <section key={s.name} className="rounded-lg border border-border bg-card p-5">
                <h2 className="text-xl font-semibold">
                  {i + 1}. {s.name}
                </h2>
                <p className="mt-2 text-base text-muted-foreground">{s.focus}</p>
                <dl className="mt-3 grid sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="font-medium">Prismodell</dt>
                    <dd className="text-muted-foreground">{s.pricing}</dd>
                  </div>
                  <div>
                    <dt className="font-medium">Passar</dt>
                    <dd className="text-muted-foreground">{s.fit}</dd>
                  </div>
                </dl>
              </section>
            ))}
          </div>

          <h2 className="text-2xl font-semibold mt-12">Så väljer du personalliggare</h2>
          <ul className="mt-3 space-y-2">
            {[
              "Krävs ID06-kort av byggherren, eller räcker QR-incheckning i mobilen?",
              "Betalar du per projekt eller per anställd — och hur ser kostnaden ut när arbetslaget växlar?",
              "Finns bindningstid och uppstartsavgift?",
              "Kan utländska arbetare checka in på sitt eget språk?",
              "Går det att visa liggaren och exportera XML direkt vid ett kontrollbesök?",
            ].map((t) => (
              <li key={t} className="flex gap-2 text-base text-muted-foreground">
                <MarketingCheck />
                <span>{t}</span>
              </li>
            ))}
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor</h2>
          <div className="mt-4 space-y-5">
            <VsFaq
              q="Vad kostar Byggliggaren?"
              a="Byggliggaren kostar 299 kr per månad och aktivt projekt exklusive moms, utan uppstartsavgift och utan kostnad per person. Jämför alltid totalkostnaden för ditt projekt hos de leverantörer du överväger."
            />
            <VsFaq
              q="Måste personalliggaren vara elektronisk?"
              a="Ja. Skatteverket kräver en elektronisk personalliggare på byggarbetsplatser där byggkostnaden överstiger fyra prisbasbelopp. Papperslistor räcker inte."
            />
            <VsFaq
              q="Godkänner Skatteverket vissa leverantörer?"
              a="Nej. Skatteverket godkänner eller certifierar inga system. Ansvaret ligger på byggherren och entreprenörerna att liggaren uppfyller kraven — därför är löpande registrering och XML-export viktigt."
            />
          </div>

          <VsCta />

          <p className="mt-8 text-base text-muted-foreground">
            Djupare jämförelser:{" "}
            <Link to="/jamfor" className="text-primary hover:underline">
              stor jämförelse
            </Link>
          </p>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
