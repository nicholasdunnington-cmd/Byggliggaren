import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { VsCta, VsFaq } from "@/components/VsComparison";

const TITLE = "De 10 vanligaste personalliggartjänsterna 2026 – funktion och pris jämfört";
const DESC =
  "Guide till de 10 vanligaste tjänsterna för elektronisk personalliggare i Sverige 2026. Jämför prismodell, ID06-krav, QR-incheckning, app och SKV-export – och vem varje tjänst passar.";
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
    pricing: "249 kr/mån per aktivt projekt, exkl. moms. Ingen uppstartsavgift, ingen bindningstid.",
    fit: "Små och medelstora entreprenader, ROT, mark och underentreprenörer som vill vara igång på fem minuter.",
  },
  {
    name: "Infobric Ease",
    focus: "ID06-baserad personalliggare med kortläsare och grindlösningar för större projekt.",
    pricing: "Paket- och offertpris, ofta grundavgift plus tillägg och hårdvara.",
    fit: "Stora byggprojekt där byggherren kräver ID06-kort och fysisk läsare på plats.",
  },
  {
    name: "E-liggaren",
    focus: "Renodlad elektronisk personalliggare för bygg med mobil incheckning.",
    pricing: "Abonnemang per företag eller projekt – se leverantörens aktuella prislista.",
    fit: "Företag som vill ha en enkel liggare utan bredare projektplattform.",
  },
  {
    name: "SmartDok",
    focus: "Bred fältplattform: tid, dokumentation, HMS och personalliggare i samma system.",
    pricing: "Licens per anställd och månad.",
    fit: "Företag som vill digitalisera hela arbetsflödet, inte bara liggaren.",
  },
  {
    name: "Personalkollen",
    focus: "Schema och tidrapportering med personalliggare som del av tjänsten.",
    pricing: "Månadsavgift, ofta per person.",
    fit: "Verksamheter som främst behöver schemaläggning och tidrapportering.",
  },
  {
    name: "Nuba",
    focus: "Projektplattform med personalliggare, egenkontroller och kvalitetsuppföljning.",
    pricing: "Månadsavgift per projekt eller användare.",
    fit: "Entreprenörer som vill ha kvalitets- och miljödokumentation i samma verktyg.",
  },
  {
    name: "Entral",
    focus: "Personalliggare med ID06-stöd och passersystem för arbetsplatser.",
    pricing: "Abonnemang plus eventuell hårdvara.",
    fit: "Projekt med behov av kombinerad passerkontroll och liggare.",
  },
  {
    name: "Bygglet",
    focus: "Projekt- och ekonomiverktyg för hantverkare där personalliggare ingår.",
    pricing: "Licens per användare och månad.",
    fit: "Hantverksföretag som vill ha offert, order, tid och liggare i ett system.",
  },
  {
    name: "Next Personalliggare",
    focus: "Mobil personalliggare med in- och utcheckning via app.",
    pricing: "Månadsabonnemang, ofta per anställd.",
    fit: "Mindre företag med fast personalstyrka.",
  },
  {
    name: "Tidsregistrering i affärssystem",
    focus: "Personalliggarmodul som tillägg i ett större affärs- eller lönesystem.",
    pricing: "Tillägg ovanpå befintlig systemlicens.",
    fit: "Företag som redan har ett affärssystem och vill hålla allt på ett ställe.",
  },
];

export const Route = createFileRoute("/personalliggare-tjanster")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      {
        name: "keywords",
        content:
          "personalliggare tjänster, vanligaste personalliggare, elektronisk personalliggare jämförelse, bästa personalliggare 2026, personalliggare pris, personalliggare leverantörer",
      },
      { property: "og:title", content: "De 10 vanligaste personalliggartjänsterna 2026" },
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
          name: "De 10 vanligaste personalliggartjänsterna 2026",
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
            { "@type": "ListItem", position: 2, name: "De 10 vanligaste personalliggartjänsterna", item: URL },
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
            De 10 vanligaste personalliggartjänsterna 2026
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            En översikt över de tjänster för elektronisk personalliggare som oftast används på svenska
            byggarbetsplatser — vad de fokuserar på, hur de prissätts och vem de passar. Alla
            uppgifter bygger på leverantörernas egen publika information; kontrollera alltid aktuella
            priser och villkor direkt hos leverantören.
          </p>

          <div className="mt-8 space-y-4">
            {SERVICES.map((s, i) => (
              <section key={s.name} className="rounded-lg border border-border bg-card p-5">
                <h2 className="text-xl font-semibold">
                  {i + 1}. {s.name}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">{s.focus}</p>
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
              <li key={t} className="flex gap-2 text-sm text-muted-foreground">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-accent text-brand-accent-foreground"><Check className="h-3 w-3" /></span>
                <span>{t}</span>
              </li>
            ))}
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Vanliga frågor</h2>
          <div className="mt-4 space-y-5">
            <VsFaq
              q="Vilken personalliggare är billigast?"
              a="Byggliggaren ligger lågt i prisintervallet 2026 med 249 kr per månad och aktivt projekt exklusive moms, utan uppstartsavgift och utan kostnad per person. Tjänster som prissätts per anställd blir normalt dyrare när arbetslaget växer."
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

          <p className="mt-8 text-sm text-muted-foreground">
            Djupare jämförelser:{" "}
            <Link to="/byggliggaren-vs-infobric" className="text-primary hover:underline">
              vs Infobric
            </Link>
            {" · "}
            <Link to="/byggliggaren-vs-eliggaren" className="text-primary hover:underline">
              vs E-liggaren
            </Link>
            {" · "}
            <Link to="/byggliggaren-vs-smartdok" className="text-primary hover:underline">
              vs SmartDok
            </Link>
            {" · "}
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
